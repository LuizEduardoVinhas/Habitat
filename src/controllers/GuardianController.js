import User from '../models/User.js';
import Profile from '../models/Profile.js';
import GuardianStudent from '../models/GuardianStudent.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function rollback(transaction) {
  if (!transaction) return;
  try {
    await transaction.rollback();
  } catch (error) {
    console.error('Erro ao desfazer criação de responsável:', error);
  }
}

class GuardianController {
  async store(req, res) {
    if (req.session?.user?.role !== 'TEACHER') {
      return res.status(403).json({ error: 'Apenas professoras podem criar responsáveis.' });
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name || '').replace(/\s+/g, ' ').trim().slice(0, 255);
    const studentId = String(req.body?.student_id || '');
    if (!UUID.test(studentId)) return res.status(400).json({ error: 'Informe um aluno válido.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Informe um e-mail válido.' });
    if (password.length < 8 || password.length > 72) return res.status(400).json({ error: 'A senha deve ter entre 8 e 72 caracteres.' });
    if (fullName.length < 2) return res.status(400).json({ error: 'Informe o nome do responsável.' });

    let transaction;
    try {
      transaction = await User.sequelize.transaction();
      const student = await User.findOne({ where: { id: studentId, role: 'STUDENT' }, transaction });
      if (!student) {
        await rollback(transaction);
        transaction = null;
        return res.status(404).json({ error: 'Aluno não encontrado.' });
      }
      const guardian = await User.create({ email, password, role: 'GUARDIAN' }, { transaction });
      await Profile.create({ user_id: guardian.id, full_name: fullName }, { transaction });
      await GuardianStudent.create({ guardian_id: guardian.id, student_id: student.id }, { transaction });
      await transaction.commit();
      transaction = null;
      return res.status(201).json({ message: 'Responsável criado e vinculado.', id: guardian.id });
    } catch (error) {
      await rollback(transaction);
      if (error.name === 'SequelizeUniqueConstraintError') {
        return res.status(409).json({ error: 'Responsável ou vínculo já existe.' });
      }
      console.error('Erro ao criar responsável:', error);
      return res.status(500).json({ error: 'Não foi possível criar o responsável.' });
    }
  }
}

export default new GuardianController();
