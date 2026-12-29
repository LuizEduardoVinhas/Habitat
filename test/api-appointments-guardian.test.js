import assert from 'node:assert/strict';
import test from 'node:test';
import { Sequelize } from 'sequelize';
import AppointmentController from '../src/controllers/AppointmentController.js';
import ApiGuardianController from '../src/controllers/ApiGuardianController.js';
import { apiAuthenticated, apiRole } from '../src/middlewares/apiAuthMiddleware.js';
import { csrfProtection } from '../src/middlewares/csrfMiddleware.js';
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

function response() {
  return {
    statusCode: 200,
    body: null,
    locals: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function futureAppointmentTime(hour) {
  const date = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date).map(({ type, value }) => [type, value]));
  return new Date(`${parts.year}-${parts.month}-${parts.day}T${hour}:00:00-03:00`);
}

test('appointment and guardian API access, CSRF, and shared EJS behavior', async () => {
  const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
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
  const smtpKeys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
  const oldSmtpValues = Object.fromEntries(smtpKeys.map((key) => [key, process.env[key]]));

  try {
    for (const model of models) model.init(sequelize);
    for (const model of models) model.associate?.(sequelize.models);
    await sequelize.sync({ force: true });
    smtpKeys.forEach((key) => { process.env[key] = ''; });

    const teacher = await User.create({ email: 'teacher@test.invalid', password: 'test-password', role: 'TEACHER' });
    const student = await User.create({ email: 'student@test.invalid', password: 'test-password', role: 'STUDENT' });
    const guardian = await User.create({ email: 'guardian@test.invalid', password: 'test-password', role: 'GUARDIAN' });
    const unlinkedGuardian = await User.create({ email: 'unlinked@test.invalid', password: 'test-password', role: 'GUARDIAN' });
    const outsider = await User.create({ email: 'outsider@test.invalid', password: 'test-password', role: 'STUDENT' });
    for (const [user, fullName] of [
      [teacher, 'Teacher'],
      [student, 'Student'],
      [guardian, 'Guardian'],
      [unlinkedGuardian, 'Unlinked Guardian'],
      [outsider, 'Outsider'],
    ]) {
      await Profile.create({ user_id: user.id, full_name: fullName });
    }
    await GuardianStudent.create({ guardian_id: guardian.id, student_id: student.id });
    const area = await SubjectArea.create({ code: 'LANGUAGES', name: 'Linguagens' });

    const appointmentResponse = response();
    await AppointmentController.store({
      path: '/api/appointments',
      session: { user: { id: student.id, role: 'STUDENT' } },
      body: {
        subject_area_id: area.id,
        start_time: futureAppointmentTime('17'),
        student_name: 'Student',
        guardian_contact: 'Guardian, 99999999',
        profile: ['TDAH'],
        observations: 'Observação de teste.',
      },
    }, appointmentResponse);
    assert.equal(appointmentResponse.statusCode, 201);
    assert.equal(appointmentResponse.body.data.appointment.status, 'PENDING');
    assert.equal(appointmentResponse.body.data.appointment.studentId, student.id);
    assert.equal(appointmentResponse.body.data.emailNotification, 'not_configured');
    const appointmentId = appointmentResponse.body.data.appointment.id;

    const studentAppointments = response();
    await AppointmentController.list({
      session: { user: { id: student.id, role: 'STUDENT' } },
    }, studentAppointments);
    assert.equal(studentAppointments.body.data.meta.total, 1);
    assert.equal(studentAppointments.body.data.items[0].request, undefined);

    const teacherAppointments = response();
    await AppointmentController.list({
      session: { user: { id: teacher.id, role: 'TEACHER' } },
    }, teacherAppointments);
    assert.equal(teacherAppointments.body.data.items[0].request.guardianContact, 'Guardian, 99999999');

    const guardianStudents = response();
    await ApiGuardianController.students({
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
    }, guardianStudents);
    assert.equal(guardianStudents.statusCode, 200);
    assert.deepEqual(guardianStudents.body.data.items.map((item) => item.id), [student.id]);

    const guardianAppointments = response();
    await AppointmentController.list({
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
    }, guardianAppointments);
    assert.equal(guardianAppointments.body.data.meta.total, 1);
    assert.equal(guardianAppointments.body.data.items[0].request, undefined);

    const unlinkedAppointments = response();
    await AppointmentController.list({
      session: { user: { id: unlinkedGuardian.id, role: 'GUARDIAN' } },
    }, unlinkedAppointments);
    assert.equal(unlinkedAppointments.body.data.meta.total, 0);

    const guardianDashboard = response();
    await ApiGuardianController.dashboard({
      params: { studentId: student.id },
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
    }, guardianDashboard);
    assert.equal(guardianDashboard.statusCode, 200);
    assert.equal(guardianDashboard.body.data.appointments.length, 1);

    const privateDashboard = response();
    await ApiGuardianController.dashboard({
      params: { studentId: outsider.id },
      session: { user: { id: guardian.id, role: 'GUARDIAN' } },
    }, privateDashboard);
    assert.equal(privateDashboard.statusCode, 404);
    assert.equal(privateDashboard.body.error.code, 'NOT_FOUND');

    const confirmed = response();
    await AppointmentController.updateStatus({
      path: '/api/appointments/:id/status',
      params: { id: appointmentId },
      body: { status: 'CONFIRMED' },
    }, confirmed);
    assert.equal(confirmed.statusCode, 200);
    assert.equal(confirmed.body.data.appointment.status, 'CONFIRMED');
    assert.equal(confirmed.body.data.appointment.subjectArea.name, 'Linguagens');

    const invalidStatus = response();
    await AppointmentController.updateStatus({
      path: '/api/appointments/:id/status',
      params: { id: appointmentId },
      body: { status: 'UNKNOWN' },
    }, invalidStatus);
    assert.equal(invalidStatus.statusCode, 400);
    assert.equal(invalidStatus.body.error.code, 'VALIDATION_ERROR');

    const unauthorized = response();
    apiAuthenticated({ session: {} }, unauthorized, () => assert.fail('Unauthenticated request must not continue.'));
    assert.equal(unauthorized.statusCode, 401);
    assert.equal(unauthorized.body.error.code, 'UNAUTHENTICATED');

    const wrongRole = response();
    apiRole('TEACHER')({ session: { user: { role: 'STUDENT' } } }, wrongRole, () => assert.fail('Non-teacher must not continue.'));
    assert.equal(wrongRole.statusCode, 403);

    const invalidCsrf = response();
    csrfProtection({
      path: '/api/appointments',
      method: 'POST',
      session: { csrfToken: 'a'.repeat(64) },
      body: {},
      get: () => 'invalid',
      is: () => false,
    }, invalidCsrf, () => assert.fail('Invalid CSRF token must not continue.'));
    assert.equal(invalidCsrf.statusCode, 403);
    assert.equal(invalidCsrf.body.error.code, 'INVALID_CSRF');

    const htmlResponse = response();
    await AppointmentController.store({
      path: '/appointments',
      session: {},
      body: {
        subject_area_id: area.id,
        start_time: futureAppointmentTime('14'),
        student_name: 'Visitante',
        guardian_contact: 'Contato de teste',
      },
    }, htmlResponse);
    assert.equal(htmlResponse.statusCode, 201);
    assert.equal(htmlResponse.body.message, 'Solicitação enviada com sucesso.');
    assert.equal(htmlResponse.body.data, undefined);
  } finally {
    smtpKeys.forEach((key) => {
      if (oldSmtpValues[key] === undefined) delete process.env[key];
      else process.env[key] = oldSmtpValues[key];
    });
    await sequelize.close();
  }
});
