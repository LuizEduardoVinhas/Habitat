import fs from 'fs';
import path from 'path';
import { Op } from 'sequelize';
import Conversation from '../models/Conversation.js';
import ConversationAttachment from '../models/ConversationAttachment.js';
import ConversationMessage from '../models/ConversationMessage.js';
import ConversationParticipant from '../models/ConversationParticipant.js';
import GuardianStudent from '../models/GuardianStudent.js';
import Profile from '../models/Profile.js';
import User from '../models/User.js';
import {
  conversationUploadDir,
  discardConversationFile,
  validConversationFileSignature,
} from '../utils/conversationFiles.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cleanText = (value) => String(value ?? '').replace(/\r\n/g, '\n').trim();

function apiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function safeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    role: user.role,
    name: user.profile?.full_name || null,
  };
}

function safeAttachment(attachment) {
  if (!attachment) return null;
  return {
    id: attachment.id,
    filename: attachment.original_filename,
    mimeType: attachment.mime_type,
    sizeBytes: attachment.size_bytes,
    createdAt: attachment.createdAt,
  };
}

function safeMessage(message) {
  return {
    id: message.id,
    conversationId: message.conversation_id,
    text: message.body,
    sender: safeUser(message.sender),
    attachment: safeAttachment(message.attachment),
    createdAt: message.createdAt,
  };
}

function safeConversation(conversation, participantRows = []) {
  return {
    id: conversation.id,
    studentId: conversation.student_id,
    teacherId: conversation.teacher_id,
    student: safeUser(conversation.student),
    teacher: safeUser(conversation.teacher),
    participants: participantRows.map(({ user_id, role }) => ({ userId: user_id, role })),
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}

async function hasCurrentGuardianLink(guardianId, studentId) {
  return !!await GuardianStudent.findOne({
    where: { guardian_id: guardianId, student_id: studentId },
  });
}

async function canAccessConversation(user, conversation) {
  const participant = await ConversationParticipant.findOne({
    where: { conversation_id: conversation.id, user_id: user.id, role: user.role },
  });
  if (!participant) return false;
  if (user.role === 'TEACHER') return conversation.teacher_id === user.id;
  if (user.role === 'STUDENT') return conversation.student_id === user.id;
  if (user.role === 'GUARDIAN') return hasCurrentGuardianLink(user.id, conversation.student_id);
  return false;
}

export async function requireConversationParticipant(req, res, next) {
  try {
    const { conversationId } = req.params;
    if (!UUID.test(conversationId)) return apiError(res, 404, 'NOT_FOUND', 'Conversa não encontrada.');
    const conversation = await Conversation.findByPk(conversationId);
    if (!conversation || !(await canAccessConversation(req.session.user, conversation))) {
      return apiError(res, 404, 'NOT_FOUND', 'Conversa não encontrada.');
    }
    req.conversation = conversation;
    return next();
  } catch (error) {
    console.error('Erro ao verificar participante da conversa:', error);
    return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível verificar o acesso à conversa.');
  }
}

class ApiConversationController {
  async list(req, res) {
    try {
      const membershipRows = await ConversationParticipant.findAll({
        where: { user_id: req.session.user.id, role: req.session.user.role },
        attributes: ['conversation_id'],
      });
      const ids = membershipRows.map((row) => row.conversation_id);
      if (!ids.length) return res.status(200).json({ data: { items: [], meta: { total: 0 } } });

      const conversations = await Conversation.findAll({
        where: { id: { [Op.in]: ids } },
        include: [
          { model: User, as: 'student', attributes: ['id', 'role'], include: [{ model: Profile, as: 'profile', attributes: ['full_name'] }] },
          { model: User, as: 'teacher', attributes: ['id', 'role'], include: [{ model: Profile, as: 'profile', attributes: ['full_name'] }] },
        ],
        order: [['updatedAt', 'DESC']],
      });
      const visible = [];
      for (const conversation of conversations) {
        if (!(await canAccessConversation(req.session.user, conversation))) continue;
        const participants = await ConversationParticipant.findAll({
          where: { conversation_id: conversation.id },
          attributes: ['user_id', 'role'],
          order: [['createdAt', 'ASC']],
        });
        visible.push(safeConversation(conversation, participants));
      }
      return res.status(200).json({ data: { items: visible, meta: { total: visible.length } } });
    } catch (error) {
      console.error('Erro ao listar conversas:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível listar as conversas.');
    }
  }

  async open(req, res) {
    const user = req.session.user;
    const suppliedStudentId = String(req.body?.student_id || '');
    const suppliedTeacherId = String(req.body?.teacher_id || '');
    let studentId;
    let teacherId;

    if (user.role === 'TEACHER') {
      if (!UUID.test(suppliedStudentId)) return apiError(res, 400, 'VALIDATION_ERROR', 'Informe um aluno válido.');
      if (suppliedTeacherId && !UUID.test(suppliedTeacherId)) return apiError(res, 400, 'VALIDATION_ERROR', 'Informe uma professora válida.');
      if (suppliedTeacherId && suppliedTeacherId !== user.id) return apiError(res, 403, 'FORBIDDEN', 'A professora só pode abrir a própria conversa.');
      studentId = suppliedStudentId;
      teacherId = user.id;
    } else if (user.role === 'STUDENT') {
      if (suppliedStudentId && suppliedStudentId !== user.id) return apiError(res, 404, 'NOT_FOUND', 'Conversa não encontrada.');
      if (!UUID.test(suppliedTeacherId)) return apiError(res, 400, 'VALIDATION_ERROR', 'Informe uma professora válida.');
      studentId = user.id;
      teacherId = suppliedTeacherId;
    } else if (user.role === 'GUARDIAN') {
      if (!UUID.test(suppliedStudentId) || !UUID.test(suppliedTeacherId)) {
        return apiError(res, 400, 'VALIDATION_ERROR', 'Informe um aluno e uma professora válidos.');
      }
      if (!(await hasCurrentGuardianLink(user.id, suppliedStudentId))) {
        return apiError(res, 404, 'NOT_FOUND', 'Conversa não encontrada.');
      }
      studentId = suppliedStudentId;
      teacherId = suppliedTeacherId;
    } else {
      return apiError(res, 403, 'FORBIDDEN', 'Papel sem acesso a conversas.');
    }

    try {
      const student = await User.findOne({ where: { id: studentId, role: 'STUDENT' } });
      const teacher = await User.findOne({ where: { id: teacherId, role: 'TEACHER' } });
      if (!student || !teacher) return apiError(res, 404, 'NOT_FOUND', 'Aluno ou professora não encontrado.');

      const transaction = await Conversation.sequelize.transaction();
      let conversation;
      let created;
      try {
        [conversation, created] = await Conversation.findOrCreate({
          where: { student_id: studentId, teacher_id: teacherId },
          defaults: { student_id: studentId, teacher_id: teacherId },
          transaction,
        });
        const linkedGuardianRows = await GuardianStudent.findAll({
          where: { student_id: studentId },
          attributes: ['guardian_id'],
          transaction,
        });
        const guardianIds = linkedGuardianRows.map((row) => row.guardian_id);
        const validGuardians = guardianIds.length
          ? await User.findAll({ where: { id: { [Op.in]: guardianIds }, role: 'GUARDIAN' }, attributes: ['id'], transaction })
          : [];
        const validGuardianIds = validGuardians.map(({ id }) => id);
        const staleGuardianWhere = {
          conversation_id: conversation.id,
          role: 'GUARDIAN',
          ...(validGuardianIds.length ? { user_id: { [Op.notIn]: validGuardianIds } } : {}),
        };
        await ConversationParticipant.destroy({ where: staleGuardianWhere, transaction });
        const participants = [
          { conversation_id: conversation.id, user_id: studentId, role: 'STUDENT' },
          { conversation_id: conversation.id, user_id: teacherId, role: 'TEACHER' },
          ...validGuardians.map(({ id }) => ({ conversation_id: conversation.id, user_id: id, role: 'GUARDIAN' })),
        ];
        await ConversationParticipant.bulkCreate(participants, { ignoreDuplicates: true, transaction });
        await transaction.commit();
      } catch (error) {
        await transaction.rollback();
        throw error;
      }

      const participants = await ConversationParticipant.findAll({
        where: { conversation_id: conversation.id },
        attributes: ['user_id', 'role'],
        order: [['createdAt', 'ASC']],
      });
      const hydrated = await Conversation.findByPk(conversation.id, {
        include: [
          { model: User, as: 'student', attributes: ['id', 'role'], include: [{ model: Profile, as: 'profile', attributes: ['full_name'] }] },
          { model: User, as: 'teacher', attributes: ['id', 'role'], include: [{ model: Profile, as: 'profile', attributes: ['full_name'] }] },
        ],
      });
      return res.status(created ? 201 : 200).json({
        data: { conversation: safeConversation(hydrated, participants), created },
      });
    } catch (error) {
      console.error('Erro ao abrir conversa:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível abrir a conversa.');
    }
  }

  async messages(req, res) {
    const parsedLimit = Number(req.query.limit ?? 50);
    const parsedOffset = Number(req.query.offset ?? 0);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100
      || !Number.isInteger(parsedOffset) || parsedOffset < 0) {
      return apiError(res, 400, 'VALIDATION_ERROR', 'Paginação inválida; limit deve ser de 1 a 100 e offset não negativo.');
    }
    try {
      const result = await ConversationMessage.findAndCountAll({
        where: { conversation_id: req.conversation.id },
        include: [
          { model: User, as: 'sender', attributes: ['id', 'role'], include: [{ model: Profile, as: 'profile', attributes: ['full_name'] }] },
          { model: ConversationAttachment, as: 'attachment', attributes: ['id', 'original_filename', 'mime_type', 'size_bytes', 'createdAt'] },
        ],
        order: [['createdAt', 'ASC']],
        limit: parsedLimit,
        offset: parsedOffset,
        distinct: true,
      });
      return res.status(200).json({
        data: {
          items: result.rows.map(safeMessage),
          meta: { total: result.count, limit: parsedLimit, offset: parsedOffset },
        },
      });
    } catch (error) {
      console.error('Erro ao listar mensagens:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível listar as mensagens.');
    }
  }

  async sendMessage(req, res) {
    const file = req.file;
    try {
      const text = cleanText(req.body?.text);
      if (text.length > 4000) {
        discardConversationFile(file);
        return apiError(res, 400, 'VALIDATION_ERROR', 'A mensagem deve ter no máximo 4.000 caracteres.');
      }
      if (!text && !file) return apiError(res, 400, 'VALIDATION_ERROR', 'Escreva uma mensagem ou anexe um arquivo.');
      if (file && !validConversationFileSignature(file)) {
        discardConversationFile(file);
        return apiError(res, 400, 'VALIDATION_ERROR', 'O conteúdo do anexo não corresponde ao formato informado.');
      }

      const transaction = await ConversationMessage.sequelize.transaction();
      let message;
      try {
        message = await ConversationMessage.create({
          conversation_id: req.conversation.id,
          sender_id: req.session.user.id,
          body: text || null,
        }, { transaction });
        if (file) {
          const originalFilename = String(file.originalname || 'anexo')
            .replace(/[\\/\u0000-\u001f]/g, '')
            .trim()
            .slice(0, 255) || 'anexo';
          await ConversationAttachment.create({
            message_id: message.id,
            storage_name: path.basename(file.filename),
            original_filename: originalFilename,
            mime_type: file.mimetype,
            size_bytes: file.size,
          }, { transaction });
        }
        await req.conversation.update({ updatedAt: new Date() }, { transaction });
        await transaction.commit();
      } catch (error) {
        await transaction.rollback();
        throw error;
      }

      const saved = await ConversationMessage.findByPk(message.id, {
        include: [
          { model: User, as: 'sender', attributes: ['id', 'role'], include: [{ model: Profile, as: 'profile', attributes: ['full_name'] }] },
          { model: ConversationAttachment, as: 'attachment', attributes: ['id', 'original_filename', 'mime_type', 'size_bytes', 'createdAt'] },
        ],
      });
      return res.status(201).json({ data: { message: safeMessage(saved) } });
    } catch (error) {
      discardConversationFile(file);
      console.error('Erro ao enviar mensagem:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível enviar a mensagem.');
    }
  }

  async downloadAttachment(req, res) {
    const { attachmentId } = req.params;
    if (!UUID.test(attachmentId)) return apiError(res, 404, 'NOT_FOUND', 'Anexo não encontrado.');
    try {
      const attachment = await ConversationAttachment.findByPk(attachmentId, {
        include: [{
          model: ConversationMessage,
          as: 'message',
          attributes: ['id', 'conversation_id'],
        }],
      });
      if (!attachment || attachment.message?.conversation_id !== req.conversation.id) {
        return apiError(res, 404, 'NOT_FOUND', 'Anexo não encontrado.');
      }
      const filename = path.basename(attachment.storage_name);
      const filePath = path.resolve(conversationUploadDir, filename);
      if (!filePath.startsWith(`${conversationUploadDir}${path.sep}`) || !fs.existsSync(filePath)) {
        return apiError(res, 404, 'NOT_FOUND', 'Anexo não encontrado.');
      }
      res.set('Content-Type', attachment.mime_type);
      return res.download(filePath, attachment.original_filename, (error) => {
        if (error) {
          console.error('Erro ao baixar anexo:', error);
          if (!res.headersSent) apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível baixar o anexo.');
        }
      });
    } catch (error) {
      console.error('Erro ao localizar anexo:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível baixar o anexo.');
    }
  }
}

export default new ApiConversationController();
