import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { once } from 'node:events';
import session from 'express-session';
import { Sequelize } from 'sequelize';
import apiAuthRoutes from '../src/routes/apiAuthRoutes.js';
import apiConversationRoutes from '../src/routes/apiConversationRoutes.js';
import apiResourceRoutes from '../src/routes/apiResourceRoutes.js';
import viewRoutes from '../src/routes/viewRoutes.js';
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
import { submissionUploadDir } from '../src/controllers/SubmissionController.js';
import { uploadDir as materialUploadDir, materialFilePath } from '../src/controllers/MaterialController.js';
import { conversationUploadDir } from '../src/utils/conversationFiles.js';
import { helpers } from '../src/utils/view-helpers.js';
import site from '../src/config/site.js';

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
const testPassword = 'LocalTestPassword-42';
const fixturePath = path.resolve('api/bruno/fixtures/submission.pdf');
const pdfFixture = fs.readFileSync(fixturePath);

function makeClient() {
  return { cookie: null, csrfToken: null };
}

async function request(baseUrl, client, route, options = {}) {
  const headers = new Headers(options.headers || {});
  if (client.cookie) headers.set('cookie', client.cookie);
  if (options.csrfToken !== undefined) headers.set('X-CSRF-Token', options.csrfToken);

  let body;
  if (options.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.json);
  } else if (options.form) {
    body = options.form;
  }

  const response = await fetch(`${baseUrl}${route}`, {
    method: options.method || 'GET',
    headers,
    body,
    redirect: 'manual',
  });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) {
    const cookie = setCookie.split(';', 1)[0];
    client.cookie = cookie.endsWith('=') ? null : cookie;
  }

  const contentType = response.headers.get('content-type') || '';
  const responseBody = contentType.includes('application/json')
    ? await response.json()
    : Buffer.from(await response.arrayBuffer());
  return { status: response.status, headers: response.headers, body: responseBody };
}

async function getCsrf(baseUrl, client) {
  const response = await request(baseUrl, client, '/api/auth/csrf');
  assert.equal(response.status, 200);
  assert.match(response.body.data.csrfToken, /^[a-f0-9]{64}$/);
  client.csrfToken = response.body.data.csrfToken;
  return client.csrfToken;
}

async function login(baseUrl, client, email) {
  const csrfToken = await getCsrf(baseUrl, client);
  const response = await request(baseUrl, client, '/api/auth/login', {
    method: 'POST',
    csrfToken,
    json: { email, password: testPassword },
  });
  assert.equal(response.status, 200);
  return response.body.data.user;
}

function multipart(fields = {}, file = false, filename = 'test.pdf') {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, String(value));
  if (file) form.set('file', new Blob([pdfFixture], { type: 'application/pdf' }), filename);
  return form;
}

function multipartAttachment(text, file = false) {
  const form = new FormData();
  if (text) form.set('text', text);
  if (file) form.set('attachment', new Blob([pdfFixture], { type: 'application/pdf' }), 'family-document.pdf');
  return form;
}

function futureAppointmentTime() {
  const date = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return new Date(`${parts.year}-${parts.month}-${parts.day}T17:00:00-03:00`).toISOString();
}

function assertApiError(response, status, code) {
  assert.equal(response.status, status);
  assert.equal(response.body.error.code, code);
  assert.equal(typeof response.body.error.message, 'string');
}

test('API routes enforce sessions, roles, CSRF, ownership, and family isolation', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
    define: { underscored: true },
  });
  const smtpKeys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
  const previousEnvironment = Object.fromEntries(
    [...smtpKeys, 'OPENAI_API_KEY'].map((key) => [key, process.env[key]]),
  );
  const filesToRemove = [];
  let server;

  try {
    for (const model of models) model.init(sequelize);
    for (const model of models) model.associate?.(sequelize.models);
    await sequelize.sync({ force: true });

    for (const key of smtpKeys) process.env[key] = '';
    process.env.OPENAI_API_KEY = '';

    async function createUser(email, role, fullName) {
      const user = await User.create({ email, password: testPassword, role });
      await Profile.create({
        user_id: user.id,
        full_name: fullName,
        ...(role === 'STUDENT' ? {
          guardian_name: `Guardian of ${fullName}`,
          guardian_phone: '81999999999',
          guardian_relationship: 'responsável',
        } : {}),
      });
      return user;
    }

    const teacher = await createUser('teacher@test.invalid', 'TEACHER', 'Test Teacher');
    const studentA = await createUser('student-a@test.invalid', 'STUDENT', 'Student A');
    const studentB = await createUser('student-b@test.invalid', 'STUDENT', 'Student B');
    const guardianA = await createUser('guardian-a@test.invalid', 'GUARDIAN', 'Guardian A');
    const guardianB = await createUser('guardian-b@test.invalid', 'GUARDIAN', 'Guardian B');
    const unlinkedGuardian = await createUser('unlinked@test.invalid', 'GUARDIAN', 'Unlinked Guardian');
    await GuardianStudent.create({ guardian_id: guardianA.id, student_id: studentA.id });
    await GuardianStudent.create({ guardian_id: guardianB.id, student_id: studentB.id });
    const area = await SubjectArea.create({ code: 'LANGUAGES', name: 'Linguagens' });

    const app = express();
    app.set('view engine', 'ejs');
    app.set('views', path.resolve('src/views'));
    Object.assign(app.locals, helpers, { site });
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.use(session({
      secret: 'test-only-session-secret-not-for-production',
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax' },
    }));
    const { csrfProtection } = await import('../src/middlewares/csrfMiddleware.js');
    app.use(csrfProtection);
    app.use((req, res, next) => {
      res.locals.user = req.session?.user || null;
      next();
    });
    app.use(viewRoutes);
    app.use(apiAuthRoutes);
    app.use(apiResourceRoutes);
    app.use(apiConversationRoutes);
    app.use((error, req, res, next) => {
      if (res.headersSent) return next(error);
      return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Test request failed.' } });
    });

    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const anonymous = makeClient();
    const noSessionMe = await request(baseUrl, anonymous, '/api/auth/me');
    assertApiError(noSessionMe, 401, 'UNAUTHENTICATED');
    assertApiError(await request(baseUrl, anonymous, '/api/materials'), 401, 'UNAUTHENTICATED');
    assertApiError(await request(baseUrl, anonymous, '/api/submissions'), 401, 'UNAUTHENTICATED');
    assertApiError(await request(baseUrl, anonymous, '/api/appointments'), 401, 'UNAUTHENTICATED');
    assertApiError(await request(baseUrl, anonymous, '/api/guardian/students'), 401, 'UNAUTHENTICATED');
    assertApiError(await request(baseUrl, anonymous, '/api/conversations'), 401, 'UNAUTHENTICATED');

    const missingCsrf = await request(baseUrl, anonymous, '/api/auth/login', {
      method: 'POST',
      json: { email: teacher.email, password: testPassword },
    });
    assertApiError(missingCsrf, 403, 'INVALID_CSRF');

    const invalidLoginClient = makeClient();
    const invalidLoginCsrf = await getCsrf(baseUrl, invalidLoginClient);
    assertApiError(await request(baseUrl, invalidLoginClient, '/api/auth/login', {
      method: 'POST',
      csrfToken: invalidLoginCsrf,
      json: { email: teacher.email, password: 'incorrect-test-password' },
    }), 401, 'UNAUTHENTICATED');

    const teacherClient = makeClient();
    const studentAClient = makeClient();
    const studentBClient = makeClient();
    const guardianAClient = makeClient();
    const guardianBClient = makeClient();
    const unlinkedGuardianClient = makeClient();
    const teacherSession = await login(baseUrl, teacherClient, teacher.email);
    const studentASession = await login(baseUrl, studentAClient, studentA.email);
    const studentBSession = await login(baseUrl, studentBClient, studentB.email);
    const guardianASession = await login(baseUrl, guardianAClient, guardianA.email);
    const guardianBSession = await login(baseUrl, guardianBClient, guardianB.email);
    await login(baseUrl, unlinkedGuardianClient, unlinkedGuardian.email);
    for (const user of [teacherSession, studentASession, studentBSession, guardianASession, guardianBSession]) {
      assert.ok(user.id);
      assert.ok(user.name);
      assert.ok(user.email);
      assert.ok(user.role);
      assert.equal('password' in user, false);
      assert.equal('password_hash' in user, false);
    }
    assert.equal(teacherSession.role, 'TEACHER');
    assert.equal(studentASession.role, 'STUDENT');
    assert.equal(guardianASession.role, 'GUARDIAN');

    const registrationClient = makeClient();
    const registrationCsrf = await getCsrf(baseUrl, registrationClient);
    const registrationBody = {
      email: 'registered@test.invalid',
      password: testPassword,
      full_name: 'Registered Student',
      guardian_name: 'Test Guardian',
      guardian_phone: '81988887777',
      guardian_relationship: 'responsável',
    };
    const registered = await request(baseUrl, registrationClient, '/api/auth/register', {
      method: 'POST',
      csrfToken: registrationCsrf,
      json: registrationBody,
    });
    assert.equal(registered.status, 201);
    assert.equal(registered.body.data.user.role, 'STUDENT');
    assertApiError(await request(baseUrl, registrationClient, '/api/auth/register', {
      method: 'POST',
      csrfToken: registrationClient.csrfToken,
      json: registrationBody,
    }), 409, 'CONFLICT');
    assert.equal((await request(baseUrl, teacherClient, '/api/auth/me')).body.data.user.role, 'TEACHER');

    const subjectAreaId = area.id;
    const globalMaterialName = `${crypto.randomUUID()}.pdf`;
    const studentAMaterialName = `${crypto.randomUUID()}.pdf`;
    const studentBMaterialName = `${crypto.randomUUID()}.pdf`;
    for (const name of [globalMaterialName, studentAMaterialName, studentBMaterialName]) {
      const filePath = materialFilePath(name);
      fs.writeFileSync(filePath, pdfFixture);
      filesToRemove.push(filePath);
    }
    const globalMaterial = await Material.create({
      subject_area_id: subjectAreaId,
      title: 'General material',
      file_url: globalMaterialName,
    });
    const studentAMaterial = await Material.create({
      subject_area_id: subjectAreaId,
      title: 'Material for student A',
      file_url: studentAMaterialName,
      target_student_id: studentA.id,
    });
    const studentBMaterial = await Material.create({
      subject_area_id: subjectAreaId,
      title: 'Material for student B',
      file_url: studentBMaterialName,
      target_student_id: studentB.id,
    });

    const studentAMaterials = await request(baseUrl, studentAClient, '/api/materials');
    assert.equal(studentAMaterials.status, 200);
    assert.deepEqual(
      new Set(studentAMaterials.body.data.items.map((material) => material.id)),
      new Set([globalMaterial.id, studentAMaterial.id]),
    );
    const studentBMaterials = await request(baseUrl, studentBClient, '/api/materials');
    assert.equal(studentBMaterials.status, 200);
    assert.equal(studentBMaterials.body.data.items.some((material) => material.id === studentAMaterial.id), false);
    assert.equal((await request(baseUrl, teacherClient, '/api/materials')).body.data.meta.total, 3);
    assert.equal((await request(baseUrl, guardianAClient, '/api/materials')).body.data.items.some((material) => material.id === studentAMaterial.id), true);
    assert.equal((await request(baseUrl, guardianBClient, '/api/materials')).body.data.items.some((material) => material.id === studentAMaterial.id), false);
    assert.equal((await request(baseUrl, studentAClient, `/api/materials/${studentAMaterial.id}`)).status, 200);
    assertApiError(await request(baseUrl, studentAClient, `/api/materials/${studentBMaterial.id}`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, studentAClient, `/api/materials/${studentBMaterial.id}/download`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, guardianBClient, `/api/materials/${studentAMaterial.id}/download`), 404, 'NOT_FOUND');
    const materialDownload = await request(baseUrl, studentAClient, `/api/materials/${studentAMaterial.id}/download`);
    assert.equal(materialDownload.status, 200);
    assert.deepEqual(materialDownload.body.subarray(0, 5), Buffer.from('%PDF-'));

    assertApiError(await request(baseUrl, studentAClient, '/api/materials', {
      method: 'POST',
      form: multipart({ title: 'Student cannot publish' }),
    }), 403, 'FORBIDDEN');
    assertApiError(await request(baseUrl, guardianAClient, '/api/materials', {
      method: 'POST',
      form: multipart({ title: 'Guardian cannot publish' }),
    }), 403, 'FORBIDDEN');
    assertApiError(await request(baseUrl, teacherClient, '/api/materials', {
      method: 'POST',
      form: multipart({ title: 'Missing CSRF' }),
      csrfToken: 'invalid',
    }), 403, 'INVALID_CSRF');
    const createdMaterial = await request(baseUrl, teacherClient, '/api/materials', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, teacherClient),
      form: multipart({
        title: 'New local test material',
        description: 'Created without external RAG credentials.',
        subject_area_id: subjectAreaId,
        target_student_id: studentA.id,
      }, true, 'new-material.pdf'),
    });
    if (createdMaterial.body?.data?.material?.file_url) {
      filesToRemove.push(materialFilePath(createdMaterial.body.data.material.file_url));
    }
    assert.equal(createdMaterial.status, 201);
    assert.equal(createdMaterial.body.data.ragStatus, 'FAILED');
    const createdMaterialId = createdMaterial.body.data.material.id;
    assertApiError(await request(baseUrl, studentAClient, `/api/materials/${createdMaterialId}/reindex`, {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, studentAClient),
      json: {},
    }), 403, 'FORBIDDEN');
    assertApiError(await request(baseUrl, teacherClient, `/api/materials/${createdMaterialId}/reindex`, {
      method: 'POST',
      json: {},
    }), 403, 'INVALID_CSRF');
    const reindexed = await request(baseUrl, teacherClient, `/api/materials/${createdMaterialId}/reindex`, {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, teacherClient),
      json: {},
    });
    assert.equal(reindexed.status, 200);
    assert.equal(reindexed.body.data.ragStatus, 'FAILED');

    const submissionA = await request(baseUrl, studentAClient, '/api/submissions', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, studentAClient),
      form: multipart({ title: 'Student A submission', description: 'Private work.' }, true, 'student-a.pdf'),
    });
    if (submissionA.body?.data?.submission?.file_name) {
      filesToRemove.push(path.join(submissionUploadDir, submissionA.body.data.submission.file_name));
    }
    assert.equal(submissionA.status, 201);
    const submissionAId = submissionA.body.data.submission.id;
    const submissionB = await request(baseUrl, studentBClient, '/api/submissions', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, studentBClient),
      form: multipart({ title: 'Student B submission' }, true, 'student-b.pdf'),
    });
    if (submissionB.body?.data?.submission?.file_name) {
      filesToRemove.push(path.join(submissionUploadDir, submissionB.body.data.submission.file_name));
    }
    assert.equal(submissionB.status, 201);
    const submissionBId = submissionB.body.data.submission.id;

    assertApiError(await request(baseUrl, studentAClient, '/api/submissions', {
      method: 'POST',
      form: multipart({ title: 'No CSRF submission' }, true, 'no-csrf.pdf'),
    }), 403, 'INVALID_CSRF');
    assertApiError(await request(baseUrl, teacherClient, '/api/submissions', {
      method: 'POST',
      form: multipart({ title: 'Teacher cannot submit' }),
    }), 403, 'FORBIDDEN');
    assertApiError(await request(baseUrl, guardianAClient, '/api/submissions', {
      method: 'POST',
      form: multipart({ title: 'Guardian cannot submit' }),
    }), 403, 'FORBIDDEN');
    const studentASubmissions = await request(baseUrl, studentAClient, '/api/submissions');
    assert.equal(studentASubmissions.body.data.meta.total, 1);
    assert.equal(studentASubmissions.body.data.items[0].id, submissionAId);
    assert.equal((await request(baseUrl, studentBClient, '/api/submissions')).body.data.items[0].id, submissionBId);
    assert.equal((await request(baseUrl, teacherClient, '/api/submissions')).body.data.meta.total, 2);
    assertApiError(await request(baseUrl, guardianAClient, '/api/submissions'), 403, 'FORBIDDEN');
    assert.equal((await request(baseUrl, studentAClient, `/api/submissions/${submissionAId}`)).status, 200);
    assertApiError(await request(baseUrl, studentAClient, `/api/submissions/${submissionBId}`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, guardianAClient, `/api/submissions/${submissionAId}`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, studentBClient, `/api/submissions/${submissionAId}/download`), 404, 'NOT_FOUND');
    assert.equal((await request(baseUrl, teacherClient, `/api/submissions/${submissionAId}/download`)).status, 200);
    assertApiError(await request(baseUrl, studentAClient, `/api/submissions/${submissionAId}/review`, {
      method: 'PATCH',
      csrfToken: await getCsrf(baseUrl, studentAClient),
      json: { status: 'REVIEWED', teacher_response: 'No access' },
    }), 403, 'FORBIDDEN');
    assertApiError(await request(baseUrl, teacherClient, `/api/submissions/${submissionAId}/review`, {
      method: 'PATCH',
      csrfToken: 'invalid',
      json: { status: 'REVIEWED', teacher_response: 'CSRF check' },
    }), 403, 'INVALID_CSRF');
    const reviewed = await request(baseUrl, teacherClient, `/api/submissions/${submissionAId}/review`, {
      method: 'PATCH',
      csrfToken: await getCsrf(baseUrl, teacherClient),
      json: { status: 'REVIEWED', teacher_response: 'Reviewed in the local test.' },
    });
    assert.equal(reviewed.status, 200);
    assert.equal(reviewed.body.data.submission.status, 'REVIEWED');

    assertApiError(await request(baseUrl, anonymous, '/api/appointments', {
      method: 'POST',
      json: { subject_area_id: area.id, start_time: futureAppointmentTime(), student_name: 'Anonymous', guardian_contact: 'Contact 99999999' },
    }), 403, 'INVALID_CSRF');
    const appointment = await request(baseUrl, studentAClient, '/api/appointments', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, studentAClient),
      json: {
        subject_area_id: area.id,
        start_time: futureAppointmentTime(),
        student_name: 'Student A',
        guardian_contact: 'Guardian A, 81999999999',
        profile: ['TDAH'],
        observations: 'Test appointment.',
      },
    });
    assert.equal(appointment.status, 201);
    assert.equal(appointment.body.data.appointment.status, 'PENDING');
    const appointmentId = appointment.body.data.appointment.id;
    assert.equal((await request(baseUrl, studentAClient, '/api/appointments')).body.data.meta.total, 1);
    assert.equal((await request(baseUrl, studentBClient, '/api/appointments')).body.data.meta.total, 0);
    assert.equal((await request(baseUrl, guardianAClient, '/api/appointments')).body.data.meta.total, 1);
    assert.equal((await request(baseUrl, guardianBClient, '/api/appointments')).body.data.meta.total, 0);
    assertApiError(await request(baseUrl, studentAClient, `/api/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      csrfToken: await getCsrf(baseUrl, studentAClient),
      json: { status: 'CONFIRMED' },
    }), 403, 'FORBIDDEN');
    assertApiError(await request(baseUrl, teacherClient, `/api/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      csrfToken: 'invalid',
      json: { status: 'CONFIRMED' },
    }), 403, 'INVALID_CSRF');
    const confirmedAppointment = await request(baseUrl, teacherClient, `/api/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      csrfToken: await getCsrf(baseUrl, teacherClient),
      json: { status: 'CONFIRMED' },
    });
    assert.equal(confirmedAppointment.status, 200);
    assert.equal(confirmedAppointment.body.data.appointment.status, 'CONFIRMED');
    assert.equal((await request(baseUrl, teacherClient, '/api/appointments')).body.data.meta.total, 1);

    const guardianAStudents = await request(baseUrl, guardianAClient, '/api/guardian/students');
    assert.equal(guardianAStudents.status, 200);
    assert.deepEqual(guardianAStudents.body.data.items.map((student) => student.id), [studentA.id]);
    assert.deepEqual((await request(baseUrl, guardianBClient, '/api/guardian/students')).body.data.items.map((student) => student.id), [studentB.id]);
    assert.equal((await request(baseUrl, unlinkedGuardianClient, '/api/guardian/students')).body.data.meta.total, 0);
    const guardianDashboard = await request(baseUrl, guardianAClient, `/api/guardian/students/${studentA.id}/dashboard`);
    assert.equal(guardianDashboard.status, 200);
    assert.equal(guardianDashboard.body.data.student.id, studentA.id);
    assert.equal(guardianDashboard.body.data.appointments.length, 1);
    const guardianAMaterialIds = guardianDashboard.body.data.materials.map((material) => material.id);
    assert.ok(guardianAMaterialIds.includes(globalMaterial.id));
    assert.ok(guardianAMaterialIds.includes(studentAMaterial.id));
    assert.equal(guardianAMaterialIds.includes(studentBMaterial.id), false);
    const guardianASubmissionIds = guardianDashboard.body.data.submissions.map((submission) => submission.id);
    assert.deepEqual(guardianASubmissionIds, [submissionAId]);
    const guardianBDashboard = await request(baseUrl, guardianBClient, `/api/guardian/students/${studentB.id}/dashboard`);
    assert.deepEqual(
      guardianBDashboard.body.data.submissions.map((submission) => submission.id),
      [submissionBId],
    );
    assertApiError(await request(baseUrl, guardianAClient, `/api/guardian/students/${studentB.id}/dashboard`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, guardianBClient, `/api/guardian/students/${studentA.id}/dashboard`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, unlinkedGuardianClient, `/api/guardian/students/${studentA.id}/dashboard`), 404, 'NOT_FOUND');

    const openedConversation = await request(baseUrl, teacherClient, '/api/conversations', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, teacherClient),
      json: { student_id: studentA.id },
    });
    assert.equal(openedConversation.status, 201);
    const conversationId = openedConversation.body.data.conversation.id;
    assert.equal((await request(baseUrl, guardianAClient, '/api/conversations', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, guardianAClient),
      json: { student_id: studentA.id, teacher_id: teacher.id },
    })).status, 200);
    assertApiError(await request(baseUrl, guardianBClient, '/api/conversations', {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, guardianBClient),
      json: { student_id: studentA.id, teacher_id: teacher.id },
    }), 404, 'NOT_FOUND');
    assert.equal((await request(baseUrl, guardianAClient, `/api/conversations/${conversationId}/messages`)).status, 200);
    assertApiError(await request(baseUrl, studentBClient, `/api/conversations/${conversationId}/messages`), 404, 'NOT_FOUND');
    assertApiError(await request(baseUrl, guardianAClient, `/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      csrfToken: 'invalid',
      form: multipartAttachment('Rejected for missing CSRF.'),
    }), 403, 'INVALID_CSRF');
    const sentMessage = await request(baseUrl, guardianAClient, `/api/conversations/${conversationId}/messages`, {
      method: 'POST',
      csrfToken: await getCsrf(baseUrl, guardianAClient),
      form: multipartAttachment('Document from the linked family.', true),
    });
    assert.equal(sentMessage.status, 201);
    const attachmentId = sentMessage.body.data.message.attachment.id;
    const attachment = await ConversationAttachment.findByPk(attachmentId);
    filesToRemove.push(path.join(conversationUploadDir, attachment.storage_name));
    assert.equal((await request(baseUrl, teacherClient, `/api/conversations/${conversationId}/attachments/${attachmentId}/download`)).status, 200);
    assertApiError(await request(baseUrl, studentBClient, `/api/conversations/${conversationId}/attachments/${attachmentId}/download`), 404, 'NOT_FOUND');

    for (const [client, route, expectedTitle] of [
      [studentAClient, '/student/dashboard', 'Início'],
      [teacherClient, '/admin/appointments', 'Agendamentos'],
      [guardianAClient, `/guardian/dashboard/${studentA.id}`, 'Aluno vinculado'],
    ]) {
      const page = await request(baseUrl, client, route);
      assert.equal(page.status, 200);
      assert.ok(page.body.toString().includes(expectedTitle));
    }

    const logout = await request(baseUrl, teacherClient, '/api/auth/logout', {
      method: 'DELETE',
      csrfToken: await getCsrf(baseUrl, teacherClient),
    });
    assert.equal(logout.status, 200);
    assertApiError(await request(baseUrl, teacherClient, '/api/auth/me'), 401, 'UNAUTHENTICATED');
  } finally {
    if (server) {
      const closed = once(server, 'close');
      server.close();
      await closed;
    }
    for (const filePath of new Set(filesToRemove)) {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    for (const key of smtpKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnvironment[key];
    }
    if (previousEnvironment.OPENAI_API_KEY === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousEnvironment.OPENAI_API_KEY;
    await sequelize.close();
  }
});
