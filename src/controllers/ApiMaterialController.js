import fs from 'fs';
import Material from '../models/Material.js';
import SubjectArea from '../models/SubjectArea.js';
import User from '../models/User.js';
import GuardianStudent from '../models/GuardianStudent.js';
import { discard, indexMaterial, materialFilePath } from './MaterialController.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function apiError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

async function guardianCanView(user, material) {
  if (user.role !== 'GUARDIAN') return false;
  if (!material.target_student_id) return !!await GuardianStudent.findOne({ where: { guardian_id: user.id } });
  return !!await GuardianStudent.findOne({ where: { guardian_id: user.id, student_id: material.target_student_id } });
}

async function canView(user, material) {
  if (user.role === 'TEACHER') return true;
  if (user.role === 'STUDENT') return !material.target_student_id || material.target_student_id === user.id;
  return guardianCanView(user, material);
}

function plainMaterial(material) {
  const value = material.toJSON ? material.toJSON() : material;
  return value;
}

class ApiMaterialController {
  async list(req, res) {
    try {
      const materials = await Material.findAll({ order: [['createdAt', 'DESC']] });
      const visible = [];
      for (const material of materials) if (await canView(req.session.user, material)) visible.push(plainMaterial(material));
      return res.status(200).json({ data: { items: visible, meta: { total: visible.length } } });
    } catch (error) {
      console.error('Erro ao listar materiais pela API:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível listar materiais.');
    }
  }

  async detail(req, res) {
    if (!UUID.test(req.params.id)) return apiError(res, 404, 'NOT_FOUND', 'Material não encontrado.');
    const material = await Material.findByPk(req.params.id);
    if (!material || !(await canView(req.session.user, material))) return apiError(res, 404, 'NOT_FOUND', 'Material não encontrado.');
    return res.status(200).json({ data: { material: plainMaterial(material) } });
  }

  async download(req, res) {
    if (!UUID.test(req.params.id)) return apiError(res, 404, 'NOT_FOUND', 'Material não encontrado.');
    const material = await Material.findByPk(req.params.id);
    if (!material || !(await canView(req.session.user, material))) return apiError(res, 404, 'NOT_FOUND', 'Material não encontrado.');
    const filePath = materialFilePath(material.file_url);
    if (!filePath || !fs.existsSync(filePath)) return apiError(res, 404, 'NOT_FOUND', 'Arquivo do material não encontrado.');
    return res.download(filePath, `${material.title}.pdf`);
  }

  async store(req, res) {
    const file = req.file;
    try {
      if (!file) return apiError(res, 400, 'VALIDATION_ERROR', 'Selecione um PDF para publicar.');
      const fd = fs.openSync(file.path, 'r');
      const head = Buffer.alloc(5);
      fs.readSync(fd, head, 0, 5, 0);
      fs.closeSync(fd);
      if (head.toString() !== '%PDF-') {
        discard(file);
        return apiError(res, 400, 'VALIDATION_ERROR', 'O arquivo enviado não é um PDF válido.');
      }

      const title = String(req.body?.title || '').replace(/\s+/g, ' ').trim().slice(0, 160);
      const description = String(req.body?.description || '').trim().slice(0, 4000);
      if (title.length < 3) {
        discard(file);
        return apiError(res, 400, 'VALIDATION_ERROR', 'Informe um título para o material.');
      }

      const areaId = String(req.body?.subject_area_id || '');
      if (!UUID.test(areaId) || !(await SubjectArea.findByPk(areaId))) {
        discard(file);
        return apiError(res, 404, 'NOT_FOUND', 'Área do conhecimento não encontrada.');
      }

      let target = null;
      if (req.body?.target_student_id) {
        const tid = String(req.body.target_student_id);
        const student = UUID.test(tid) ? await User.findOne({ where: { id: tid, role: 'STUDENT' } }) : null;
        if (!student) {
          discard(file);
          return apiError(res, 404, 'NOT_FOUND', 'Aluno destinatário não encontrado.');
        }
        target = student.id;
      }

      const material = await Material.create({
        subject_area_id: areaId,
        title,
        description,
        file_url: file.filename,
        target_student_id: target,
        rag_status: 'PROCESSING',
      });
      try {
        await indexMaterial(material);
      } catch (error) {
        console.error('Material publicado pela API, mas falhou a indexação RAG:', error.message);
      }
      return res.status(201).json({
        data: {
          material: plainMaterial(material),
          ragStatus: material.rag_status,
          ragChunks: material.rag_chunks,
        },
      });
    } catch (error) {
      discard(file);
      console.error('Erro ao publicar material pela API:', error);
      return apiError(res, 500, 'INTERNAL_ERROR', 'Não foi possível publicar o material.');
    }
  }

  async reindex(req, res) {
    if (!UUID.test(req.params.id)) return apiError(res, 404, 'NOT_FOUND', 'Material não encontrado.');
    const material = await Material.findByPk(req.params.id);
    if (!material) return apiError(res, 404, 'NOT_FOUND', 'Material não encontrado.');
    const filePath = materialFilePath(material.file_url);
    if (!filePath || !fs.existsSync(filePath)) return apiError(res, 404, 'NOT_FOUND', 'Arquivo do material não encontrado.');
    try {
      await indexMaterial(material);
      return res.status(200).json({ data: { material: plainMaterial(material), ragStatus: material.rag_status, ragChunks: material.rag_chunks } });
    } catch (error) {
      return res.status(200).json({ data: { material: plainMaterial(material), ragStatus: material.rag_status, ragChunks: material.rag_chunks, warning: material.rag_error } });
    }
  }
}

export default new ApiMaterialController();
