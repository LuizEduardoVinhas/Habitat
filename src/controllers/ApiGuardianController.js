import { getGuardianDashboard, listGuardianStudents } from '../services/guardianDashboardService.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function apiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

class ApiGuardianController {
  async students(req, res) {
    try {
      const items = await listGuardianStudents(req.session.user.id);
      return res.status(200).json({ data: { items, meta: { total: items.length } } });
    } catch (error) {
      console.error('Erro ao listar alunos vinculados pela API:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível listar os alunos vinculados.');
    }
  }

  async dashboard(req, res) {
    const { studentId } = req.params;
    if (!UUID.test(studentId)) return apiError(res, 404, 'NOT_FOUND', 'Aluno não encontrado.');

    try {
      const dashboard = await getGuardianDashboard(req.session.user.id, studentId);
      if (!dashboard) return apiError(res, 404, 'NOT_FOUND', 'Aluno não encontrado.');
      const { student, appointments, materials, submissions } = dashboard;
      return res.status(200).json({
        data: { student, appointments, materials, submissions },
      });
    } catch (error) {
      console.error('Erro ao carregar painel do responsável pela API:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível carregar o painel do aluno.');
    }
  }
}

export default new ApiGuardianController();
