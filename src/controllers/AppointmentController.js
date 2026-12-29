import { Op } from 'sequelize';
import Appointment from '../models/Appointment.js';
import Profile from '../models/Profile.js';
import ResearchBlock from '../models/ResearchBlock.js';
import SubjectArea from '../models/SubjectArea.js';
import { dayKey, fmtTime, parseNotes } from '../utils/view-helpers.js';
import { notifyTeacherOfAppointment } from '../services/appointmentNotificationService.js';
import GuardianStudent from '../models/GuardianStudent.js';

export const SLOTS = ['09:00', '10:30', '14:00', '15:30', '17:00']; // horários oferecidos (Recife)
export const DURATION_MS = 50 * 60 * 1000;                           // aula avaliativa de 50 minutos
const PROFILE_TAGS = ['TDAH', 'Autismo', 'Altas Habilidades', 'Ansiedade acadêmica', 'Sem diagnóstico'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function apiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function isApiRequest(req) {
  return req.path.startsWith('/api/');
}

function appointmentData(appointment, role, area = appointment.subjectArea) {
  const data = {
    id: appointment.id,
    studentId: appointment.student_id,
    subjectAreaId: appointment.subject_area_id,
    subjectArea: area ? { id: area.id, code: area.code, name: area.name } : null,
    startTime: appointment.start_time,
    endTime: appointment.end_time,
    status: appointment.status,
    createdAt: appointment.createdAt,
  };
  if (role === 'TEACHER') {
    const request = parseNotes(appointment.notes);
    data.request = {
      studentName: request.student,
      guardianContact: request.guardian,
      profile: request.tags,
      observations: request.observations,
    };
  }
  return data;
}

/** Retorna o motivo da indisponibilidade ou null se o intervalo estiver livre. */
export async function unavailableReason(start, end, ignoreId = null) {
  const overlap = { start_time: { [Op.lt]: end }, end_time: { [Op.gt]: start } };
  if (await ResearchBlock.count({ where: overlap })) return 'Este horário está reservado para a pesquisa na UFPE.';
  const where = { ...overlap, status: 'CONFIRMED' };
  if (ignoreId) where.id = { [Op.ne]: ignoreId };
  if (await Appointment.count({ where })) return 'Já existe uma aula confirmada neste horário.';
  return null;
}

class AppointmentController {
  // POST /appointments — solicitação de aula avaliativa (pública; vincula o aluno se houver sessão STUDENT)
  async store(req, res) {
    const api = isApiRequest(req);
    try {
      const b = req.body || {};
      const area = UUID.test(String(b.subject_area_id || ''))
        ? await SubjectArea.findByPk(b.subject_area_id)
        : null;
      if (!area) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Escolha uma área do conhecimento.');
        return res.status(400).json({ error: 'Escolha uma área do conhecimento.' });
      }
      const start = new Date(b.start_time);
      if (Number.isNaN(start.getTime())) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Escolha uma data e um horário.');
        return res.status(400).json({ error: 'Escolha uma data e um horário.' });
      }
      if (start.getTime() <= Date.now()) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Escolha um horário futuro.');
        return res.status(400).json({ error: 'Escolha um horário futuro.' });
      }
      if (!SLOTS.includes(fmtTime(start))) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Horário inválido.');
        return res.status(400).json({ error: 'Horário inválido.' });
      }

      const sessionUser = req.session?.user;
      const profile = sessionUser?.role === 'STUDENT'
        ? await Profile.findOne({ where: { user_id: sessionUser.id } })
        : null;
      const studentName = clean(
        b.student_name !== undefined
          ? b.student_name
          : profile?.full_name || (sessionUser?.role === 'STUDENT' ? sessionUser.full_name : ''),
        120,
      );
      const guardian = clean(
        b.guardian_contact !== undefined
          ? b.guardian_contact
          : profile?.guardian_name
            ? `${profile.guardian_name} • ${profile.guardian_phone} • ${profile.guardian_relationship}`
            : '',
        160,
      );
      if (studentName.length < 2) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Informe o nome do estudante.');
        return res.status(400).json({ error: 'Informe o nome do estudante.' });
      }
      if (guardian.length < 5) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Informe o contato do responsável.');
        return res.status(400).json({ error: 'Informe o contato do responsável.' });
      }

      const end = new Date(start.getTime() + DURATION_MS);
      const reason = await unavailableReason(start, end);
      if (reason) {
        if (api) return apiError(res, 409, 'CONFLICT', reason);
        return res.status(409).json({ error: reason });
      }

      const tags = (Array.isArray(b.profile) ? b.profile : []).filter((t) => PROFILE_TAGS.includes(t));
      const lines = [`Estudante: ${studentName}`, `Responsável: ${guardian}`];
      if (tags.length) lines.push(`Perfil: ${tags.join(', ')}`);
      const obs = clean(b.observations, 1500);
      if (obs) lines.push(`Observações: ${obs}`);

      const created = await Appointment.create({
        student_id: sessionUser && sessionUser.role === 'STUDENT' ? sessionUser.id : null,
        subject_area_id: b.subject_area_id,
        start_time: start,
        end_time: end,
        status: 'PENDING',
        notes: lines.join('\n'),
      });

      const protocol = `ST-${dayKey(start).slice(2).replace(/-/g, '')}-${created.id.slice(0, 3).toUpperCase()}`;
      created.protocol = protocol;

      let emailNotification;
      try {
        emailNotification = await notifyTeacherOfAppointment({
          appointment: created,
          area,
          studentName,
          guardian,
        });
      } catch (notificationError) {
        console.error(`Falha ao enviar notificação por e-mail do agendamento ${created.id}:`, notificationError);
        emailNotification = { status: 'failed' };
      }

      if (api) {
        return res.status(201).json({
          data: {
            appointment: appointmentData(created, null, area),
            protocol,
            emailNotification: emailNotification.status,
          },
        });
      }
      return res.status(201).json({
        message: 'Solicitação enviada com sucesso.',
        id: created.id,
        status: created.status,
        protocol,
        emailNotification: emailNotification.status,
      });
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      if (api) return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível enviar a solicitação. Tente novamente.');
      return res.status(500).json({ error: 'Não foi possível enviar a solicitação. Tente novamente.' });
    }
  }

  async list(req, res) {
    const user = req.session.user;
    try {
      let where = {};
      if (user.role === 'STUDENT') {
        where.student_id = user.id;
      } else if (user.role === 'GUARDIAN') {
        const links = await GuardianStudent.findAll({
          where: { guardian_id: user.id },
          attributes: ['student_id'],
        });
        const studentIds = links.map((link) => link.student_id);
        if (!studentIds.length) return res.status(200).json({ data: { items: [], meta: { total: 0 } } });
        where.student_id = studentIds;
      } else if (user.role !== 'TEACHER') {
        return apiError(res, 403, 'FORBIDDEN', 'Permissão insuficiente.');
      }

      const appointments = await Appointment.findAll({
        where,
        include: [{ model: SubjectArea, as: 'subjectArea', attributes: ['id', 'code', 'name'] }],
        order: [['start_time', 'ASC']],
      });
      const items = appointments.map((appointment) => appointmentData(appointment, user.role));
      return res.status(200).json({ data: { items, meta: { total: items.length } } });
    } catch (error) {
      console.error('Erro ao listar agendamentos pela API:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível listar os agendamentos.');
    }
  }

  // PATCH /admin/appointments/:id/status — aprovar (CONFIRMED) ou cancelar (CANCELLED)
  async updateStatus(req, res) {
    const api = isApiRequest(req);
    try {
      const { id } = req.params;
      const status = String(req.body?.status || '');
      const allowed = { PENDING: ['CONFIRMED', 'CANCELLED'], CONFIRMED: ['CANCELLED'] };
      if (!UUID.test(id)) {
        if (api) return apiError(res, 404, 'NOT_FOUND', 'Agendamento não encontrado.');
        return res.status(404).json({ error: 'Agendamento não encontrado.' });
      }
      const appt = await Appointment.findByPk(id, {
        include: [{ model: SubjectArea, as: 'subjectArea', attributes: ['id', 'code', 'name'] }],
      });
      if (!appt) {
        if (api) return apiError(res, 404, 'NOT_FOUND', 'Agendamento não encontrado.');
        return res.status(404).json({ error: 'Agendamento não encontrado.' });
      }
      if (!['PENDING', 'CONFIRMED', 'CANCELLED'].includes(status)) {
        if (api) return apiError(res, 400, 'VALIDATION_ERROR', 'Status de agendamento inválido.');
        return res.status(409).json({ error: 'Esta mudança de status não é permitida.' });
      }
      if (!(allowed[appt.status] || []).includes(status)) {
        if (api) return apiError(res, 409, 'CONFLICT', 'Esta mudança de status não é permitida.');
        return res.status(409).json({ error: 'Esta mudança de status não é permitida.' });
      }
      if (status === 'CONFIRMED') {
        const reason = await unavailableReason(appt.start_time, appt.end_time, appt.id);
        if (reason) {
          if (api) return apiError(res, 409, 'CONFLICT', reason);
          return res.status(409).json({ error: reason });
        }
      }
      appt.status = status;
      await appt.save();
      if (api) return res.status(200).json({ data: { appointment: appointmentData(appt, 'TEACHER') } });
      return res.status(200).json({ message: 'Status atualizado.', id: appt.id, status: appt.status });
    } catch (error) {
      console.error('Erro ao atualizar agendamento:', error);
      if (api) return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível atualizar o agendamento.');
      return res.status(500).json({ error: 'Não foi possível atualizar o agendamento.' });
    }
  }
}

export default new AppointmentController();
