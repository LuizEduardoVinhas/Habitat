import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { once } from 'node:events';
import { Sequelize } from 'sequelize';
import ApiConversationController, { requireConversationParticipant } from '../src/controllers/ApiConversationController.js';
import { apiAuthenticated } from '../src/middlewares/apiAuthMiddleware.js';
import { csrfMultipartProtection } from '../src/middlewares/csrfMiddleware.js';
import { uploadConversationAttachment } from '../src/middlewares/upload.js';
import Appointment from '../src/models/Appointment.js';
import Conversation from '../src/models/Conversation.js';
import ConversationAttachment from '../src/models/ConversationAttachment.js';
import ConversationMessage from '../src/models/ConversationMessage.js';
import ConversationParticipant from '../src/models/ConversationParticipant.js';
import GuardianStudent from '../src/models/GuardianStudent.js';
import Material from '../src/models/Material.js';
import Profile from '../src/models/Profile.js';
import ResearchBlock from '../src/models/ResearchBlock.js';
import Session from '../src/models/Session.js';
import Submission from '../src/models/Submission.js';
import SubjectArea from '../src/models/SubjectArea.js';
import User from '../src/models/User.js';
import { conversationUploadDir } from '../src/utils/conversationFiles.js';

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    set() {
      return this;
    },
    download(filePath, filename, callback) {
      this.filePath = filePath;
      this.filename = filename;
      callback?.();
      return this;
    },
  };
}

test('conversation access, messaging, attachments, CSRF, and unauthenticated responses', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
    define: { underscored: true },
  });
  const models = [
    User,
    Profile,
    SubjectArea,
    Appointment,
    ResearchBlock,
    Material,
    Submission,
    Session,
    GuardianStudent,
    Conversation,
    ConversationParticipant,
    ConversationMessage,
    ConversationAttachment,
  ];
  let uploadedFile;

  try {
    for (const model of models) model.init(sequelize);
    for (const model of models) model.associate?.(sequelize.models);
    await sequelize.sync({ force: true });

    const teacher = await User.create({ email: 'teacher@test.invalid', password: 'test-password', role: 'TEACHER' });
    const student = await User.create({ email: 'student@test.invalid', password: 'test-password', role: 'STUDENT' });
    const guardian = await User.create({ email: 'guardian@test.invalid', password: 'test-password', role: 'GUARDIAN' });
    const outsider = await User.create({ email: 'outsider@test.invalid', password: 'test-password', role: 'STUDENT' });
    for (const [user, full_name] of [[teacher, 'Teacher'], [student, 'Student'], [guardian, 'Guardian'], [outsider, 'Outsider']]) {
      await Profile.create({ user_id: user.id, full_name });
    }
    await GuardianStudent.create({ guardian_id: guardian.id, student_id: student.id });

    const teacherOpen = response();
    await ApiConversationController.open({
      session: { user: { id: teacher.id, role: 'TEACHER' } },
      body: { student_id: student.id },
    }, teacherOpen);
    assert.equal(teacherOpen.statusCode, 201);
    const conversationId = teacherOpen.body.data.conversation.id;

    const guardianOpen = response();
    await ApiConversationController.open({
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
      body: { student_id: student.id, teacher_id: teacher.id },
    }, guardianOpen);
    assert.equal(guardianOpen.statusCode, 200);
    assert.equal(guardianOpen.body.data.conversation.id, conversationId);

    const studentOpen = response();
    await ApiConversationController.open({
      session: { user: { id: student.id, role: 'STUDENT' } },
      body: { teacher_id: teacher.id },
    }, studentOpen);
    assert.equal(studentOpen.statusCode, 200);

    const listedConversations = response();
    await ApiConversationController.list({
      session: { user: { id: teacher.id, role: 'TEACHER' } },
    }, listedConversations);
    assert.equal(listedConversations.statusCode, 200);
    assert.equal(listedConversations.body.data.meta.total, 1);

    const unlinkedGuardianOpen = response();
    await ApiConversationController.open({
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
      body: { student_id: outsider.id, teacher_id: teacher.id },
    }, unlinkedGuardianOpen);
    assert.equal(unlinkedGuardianOpen.statusCode, 404);

    for (const user of [
      { id: teacher.id, role: 'TEACHER' },
      { id: student.id, role: 'STUDENT' },
      { id: guardian.id, role: 'GUARDIAN' },
    ]) {
      let nextCalled = false;
      await requireConversationParticipant({
        params: { conversationId },
        session: { user },
      }, response(), () => { nextCalled = true; });
      assert.equal(nextCalled, true);
    }

    const outsiderResponse = response();
    await requireConversationParticipant({
      params: { conversationId },
      session: { user: { id: outsider.id, role: 'STUDENT' } },
    }, outsiderResponse, () => assert.fail('A non-participant must not access the conversation.'));
    assert.equal(outsiderResponse.statusCode, 404);

    fs.mkdirSync(conversationUploadDir, { recursive: true });
    const storageName = `${crypto.randomUUID()}.pdf`;
    uploadedFile = path.join(conversationUploadDir, storageName);
    fs.copyFileSync('api/bruno/fixtures/submission.pdf', uploadedFile);
    const fileStats = fs.statSync(uploadedFile);
    const sent = response();
    await ApiConversationController.sendMessage({
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
      conversation: await Conversation.findByPk(conversationId),
      body: { text: 'Documento para a professora.' },
      file: {
        path: uploadedFile,
        filename: storageName,
        originalname: 'documento.pdf',
        mimetype: 'application/pdf',
        size: fileStats.size,
      },
    }, sent);
    assert.equal(sent.statusCode, 201);
    assert.equal(sent.body.data.message.attachment.mimeType, 'application/pdf');
    assert.equal('storage_name' in sent.body.data.message.attachment, false);

    for (const [user, text] of [
      [{ id: teacher.id, role: 'TEACHER' }, 'Resposta da professora.'],
      [{ id: student.id, role: 'STUDENT' }, 'Mensagem do aluno.'],
    ]) {
      const sentText = response();
      await ApiConversationController.sendMessage({
        session: { user },
        conversation: await Conversation.findByPk(conversationId),
        body: { text },
      }, sentText);
      assert.equal(sentText.statusCode, 201);
    }

    const listed = response();
    await ApiConversationController.messages({
      conversation: await Conversation.findByPk(conversationId),
      query: {},
    }, listed);
    assert.equal(listed.statusCode, 200);
    assert.equal(listed.body.data.meta.total, 3);

    const teacherRequest = {
      params: { conversationId },
      session: { user: { id: teacher.id, role: 'TEACHER' } },
    };
    await requireConversationParticipant(teacherRequest, response(), () => {});
    const downloaded = response();
    await ApiConversationController.downloadAttachment({
      conversation: teacherRequest.conversation,
      params: { attachmentId: sent.body.data.message.attachment.id },
    }, downloaded);
    assert.equal(downloaded.statusCode, 200);
    assert.equal(downloaded.filePath, uploadedFile);

    const authFailure = response();
    apiAuthenticated({ session: {} }, authFailure, () => assert.fail('Unauthenticated request must not continue.'));
    assert.equal(authFailure.statusCode, 401);

    const csrfFailure = response();
    csrfMultipartProtection({
      path: `/api/conversations/${conversationId}/messages`,
      session: { csrfToken: 'a'.repeat(64) },
      body: {},
      get: () => 'invalid',
    }, csrfFailure, () => assert.fail('Invalid CSRF token must not continue.'));
    assert.equal(csrfFailure.statusCode, 403);
    assert.equal(csrfFailure.body.error.code, 'INVALID_CSRF');
  } finally {
    if (uploadedFile && fs.existsSync(uploadedFile)) fs.unlinkSync(uploadedFile);
    await sequelize.close();
  }
});

test('conversation upload accepts PDF and rejects unsupported types and files over 10 MiB', async () => {
  const app = express();
  app.post('/upload', uploadConversationAttachment, (req, res) => {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(201).json({ accepted: true });
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}/upload`;

  try {
    const valid = new FormData();
    valid.append('attachment', new Blob(['%PDF-1.4\n'], { type: 'application/pdf' }), 'note.pdf');
    const accepted = await fetch(baseUrl, { method: 'POST', body: valid });
    assert.equal(accepted.status, 201);

    const unsupported = new FormData();
    unsupported.append('attachment', new Blob(['not allowed'], { type: 'text/plain' }), 'note.txt');
    const rejectedType = await fetch(baseUrl, { method: 'POST', body: unsupported });
    assert.equal(rejectedType.status, 400);
    assert.equal((await rejectedType.json()).error.code, 'UPLOAD_ERROR');

    const oversized = new FormData();
    oversized.append(
      'attachment',
      new Blob([Buffer.alloc(10 * 1024 * 1024 + 1)], { type: 'application/pdf' }),
      'large.pdf',
    );
    const rejectedSize = await fetch(baseUrl, { method: 'POST', body: oversized });
    assert.equal(rejectedSize.status, 400);
    assert.equal((await rejectedSize.json()).error.code, 'UPLOAD_ERROR');
  } finally {
    server.close();
    await once(server, 'close');
  }
});
