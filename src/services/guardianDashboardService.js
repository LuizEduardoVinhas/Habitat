import { Op } from 'sequelize';
import Appointment from '../models/Appointment.js';
import GuardianStudent from '../models/GuardianStudent.js';
import Material from '../models/Material.js';
import Profile from '../models/Profile.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';

async function linkedStudents(guardianId) {
  const links = await GuardianStudent.findAll({
    where: { guardian_id: guardianId },
    attributes: ['student_id'],
  });
  const studentIds = links.map((link) => link.student_id);
  if (!studentIds.length) return { studentIds, students: [] };

  const users = await User.findAll({
    where: { id: { [Op.in]: studentIds }, role: 'STUDENT' },
    include: [{ model: Profile, as: 'profile' }],
    order: [['email', 'ASC']],
  });
  return {
    studentIds,
    students: users.map((user) => ({
      id: user.id,
      name: user.profile?.full_name || user.email,
      email: user.email,
    })),
  };
}

export async function listGuardianStudents(guardianId) {
  return (await linkedStudents(guardianId)).students;
}

export async function getGuardianDashboard(guardianId, requestedStudentId = null) {
  const { studentIds, students } = await linkedStudents(guardianId);
  if (!studentIds.length) {
    if (requestedStudentId) return null;
    return { students, student: null, appointments: [], materials: [], submissions: [] };
  }

  const selectedId = requestedStudentId || studentIds[0];
  const student = students.find((item) => item.id === selectedId);
  if (!student) return null;

  const [appointments, materials, submissions] = await Promise.all([
    Appointment.findAll({
      where: { student_id: selectedId, status: { [Op.ne]: 'CANCELLED' } },
      order: [['start_time', 'ASC']],
      raw: true,
    }),
    Material.findAll({
      where: { [Op.or]: [{ target_student_id: null }, { target_student_id: selectedId }] },
      order: [['createdAt', 'DESC']],
      raw: true,
    }),
    Submission.findAll({
      where: { student_id: selectedId },
      order: [['createdAt', 'DESC']],
      raw: true,
    }),
  ]);

  return { students, student, appointments, materials, submissions };
}
