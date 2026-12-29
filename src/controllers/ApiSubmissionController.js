import fs from 'fs';
import path from 'path';
import Submission from '../models/Submission.js';
import { discardSubmissionFile, submissionUploadDir, validFileSignature } from './SubmissionController.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function apiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function plainSubmission(submission) {
  return submission.toJSON ? submission.toJSON() : submission;
}

class ApiSubmissionController {
  async list(req, res) {
    const user = req.session.user;
    if (user.role === 'GUARDIAN') return apiError(res, 403, 'FORBIDDEN', 'Responsáveis não têm acesso a esta lista.');
    const where = user.role === 'STUDENT' ? { student_id: user.id } : {};
    const submissions = await Submission.findAll({ where, order: [['createdAt', 'DESC']] });
    const items = submissions.map(plainSubmission);
    return res.status(200).json({ data: { items, meta: { total: items.length } } });
  }

  async detail(req, res) {
    if (!UUID.test(req.params.id)) return apiError(res, 404, 'NOT_FOUND', 'Envio não encontrado.');
    const submission = await Submission.findByPk(req.params.id);
    const user = req.session.user;
    if (!submission || (user.role === 'STUDENT' && submission.student_id !== user.id) || user.role === 'GUARDIAN') {
      return apiError(res, 404, 'NOT_FOUND', 'Envio não encontrado.');
    }
    return res.status(200).json({ data: { submission: plainSubmission(submission) } });
  }

  async store(req, res) {
    const file = req.file;
    try {
      if (!file) return apiError(res, 400, 'VALIDATION_ERROR', 'Selecione um PDF ou uma imagem JPG/PNG.');
      if (!validFileSignature(file)) {
        discardSubmissionFile(file);
        return apiError(res, 400, 'VALIDATION_ERROR', 'O conteúdo do arquivo não corresponde ao formato informado.');
      }
      const title = clean(req.body?.title, 160);
      if (title.length < 3) {
        discardSubmissionFile(file);
        return apiError(res, 400, 'VALIDATION_ERROR', 'Informe um título com pelo menos 3 caracteres.');
      }
      const originalFilename = String(file.originalname || 'material').replace(/[\\/\u0000-\u001f]/g, '').trim().slice(0, 255) || 'material';
      const submission = await Submission.create({
        student_id: req.session.user.id,
        title,
        description: clean(req.body?.description, 3000),
        file_name: path.basename(file.filename),
        original_filename: originalFilename,
        mime_type: file.mimetype,
      });
      return res.status(201).json({ data: { submission: plainSubmission(submission) } });
    } catch (error) {
      discardSubmissionFile(file);
      console.error('Erro ao enviar atividade pela API:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível enviar o material.');
    }
  }

  async download(req, res) {
    if (!UUID.test(req.params.id)) return apiError(res, 404, 'NOT_FOUND', 'Envio não encontrado.');
    const submission = await Submission.findByPk(req.params.id);
    const user = req.session.user;
    if (!submission || (user.role !== 'TEACHER' && submission.student_id !== user.id) || user.role === 'GUARDIAN') {
      return apiError(res, 404, 'NOT_FOUND', 'Envio não encontrado.');
    }
    const filename = path.basename(submission.file_name);
    const filePath = path.resolve(submissionUploadDir, filename);
    if (!filePath.startsWith(`${submissionUploadDir}${path.sep}`) || !fs.existsSync(filePath)) {
      return apiError(res, 404, 'NOT_FOUND', 'Arquivo do envio não encontrado.');
    }
    return res.download(filePath, submission.original_filename);
  }

  async review(req, res) {
    if (!UUID.test(req.params.id)) return apiError(res, 404, 'NOT_FOUND', 'Envio não encontrado.');
    const submission = await Submission.findByPk(req.params.id);
    if (!submission) return apiError(res, 404, 'NOT_FOUND', 'Envio não encontrado.');
    const status = String(req.body?.status || 'REVIEWED').trim();
    const response = String(req.body?.teacher_response || '').trim().slice(0, 4000);
    if (!['PENDING', 'REVIEWED'].includes(status)) return apiError(res, 400, 'VALIDATION_ERROR', 'Status de envio inválido.');
    if (status === 'REVIEWED' && response.length < 2) return apiError(res, 400, 'VALIDATION_ERROR', 'Escreva uma resposta para o aluno.');
    if (submission.status === 'REVIEWED' && status === 'REVIEWED') return apiError(res, 409, 'CONFLICT', 'Envio já revisado.');
    submission.teacher_id = req.session.user.id;
    submission.teacher_response = status === 'REVIEWED' ? response : null;
    submission.status = status;
    submission.reviewed_at = status === 'REVIEWED' ? new Date() : null;
    await submission.save();
    return res.status(200).json({ data: { submission: plainSubmission(submission) } });
  }
}

export default new ApiSubmissionController();
