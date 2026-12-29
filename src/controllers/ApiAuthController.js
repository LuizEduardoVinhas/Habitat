import crypto from 'crypto';
import User from '../models/User.js';
import Profile from '../models/Profile.js';

function error(res, status, code, message, details) {
  const payload = { error: { code, message } };
  if (details !== undefined) payload.error.details = details;
  return res.status(status).json(payload);
}

function publicUser(user, fullName) {
  return {
    id: user.id,
    name: fullName || 'Usuário',
    email: user.email,
    role: user.role,
  };
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((sessionError) => sessionError ? reject(sessionError) : resolve());
  });
}

function ensureCsrfToken(req, existingToken) {
  if (existingToken && /^[a-f0-9]{64}$/.test(existingToken)) {
    req.session.csrfToken = existingToken;
  }
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  return req.session.csrfToken;
}

class ApiAuthController {
  csrf(req, res) {
    return res.status(200).json({ data: { csrfToken: ensureCsrfToken(req) } });
  }

  async register(req, res) {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name || '').replace(/\s+/g, ' ').trim().slice(0, 255);
    const guardianName = String(req.body?.guardian_name || '').replace(/\s+/g, ' ').trim().slice(0, 255);
    const guardianPhone = String(req.body?.guardian_phone || '').trim().slice(0, 50);
    const guardianRelationship = String(req.body?.guardian_relationship || '').replace(/\s+/g, ' ').trim().slice(0, 80);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return error(res, 400, 'VALIDATION_ERROR', 'Informe um e-mail válido.');
    }
    if (password.length < 8 || password.length > 72) {
      return error(res, 400, 'VALIDATION_ERROR', 'A senha deve ter entre 8 e 72 caracteres.');
    }
    if (fullName.length < 2 || guardianName.length < 2 || guardianPhone.replace(/\D/g, '').length < 8 || guardianRelationship.length < 2) {
      return error(res, 400, 'VALIDATION_ERROR', 'Preencha nome, responsável, telefone e vínculo válidos.');
    }

    const csrfToken = req.session.csrfToken;
    let transaction;
    try {
      transaction = await User.sequelize.transaction();
      const user = await User.create({ email, password, role: 'STUDENT' }, { transaction });
      await Profile.create({
        user_id: user.id,
        full_name: fullName,
        guardian_name: guardianName,
        guardian_phone: guardianPhone,
        guardian_relationship: guardianRelationship,
      }, { transaction });
      await transaction.commit();

      await regenerateSession(req);
      req.session.user = publicUser(user, fullName);
      ensureCsrfToken(req, csrfToken);
      return res.status(201).json({ data: { user: req.session.user } });
    } catch (sessionError) {
      if (transaction) await transaction.rollback();
      if (sessionError.name === 'SequelizeUniqueConstraintError') {
        return error(res, 409, 'CONFLICT', 'Este e-mail já possui cadastro.');
      }
      console.error('Erro no cadastro pela API:', sessionError);
      return error(res, 500, 'INTERNAL_ERROR', 'Não foi possível concluir o cadastro.');
    }
  }

  async login(req, res) {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const remember = req.body?.remember === true;

    if (!email || !password) {
      return error(res, 400, 'VALIDATION_ERROR', 'E-mail e senha não podem ser vazios.');
    }

    const csrfToken = req.session.csrfToken;
    try {
      const user = await User.findOne({
        where: { email },
        include: [{ model: Profile, as: 'profile' }],
      });
      if (!user || !(await user.checkPassword(password))) {
        return error(res, 401, 'UNAUTHENTICATED', 'E-mail ou senha incorretos.');
      }

      const sessionUser = publicUser(user, user.profile?.full_name);
      await regenerateSession(req);
      req.session.cookie.maxAge = remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
      req.session.user = sessionUser;
      ensureCsrfToken(req, csrfToken);
      return res.status(200).json({ data: { user: sessionUser } });
    } catch (sessionError) {
      console.error('Erro no login pela API:', sessionError);
      return error(res, 500, 'INTERNAL_ERROR', 'Erro ao realizar login.');
    }
  }

  me(req, res) {
    if (!req.session?.user) {
      return error(res, 401, 'UNAUTHENTICATED', 'Não há sessão ativa.');
    }
    return res.status(200).json({ data: { user: req.session.user } });
  }

  logout(req, res) {
    if (!req.session?.user) {
      return error(res, 401, 'UNAUTHENTICATED', 'Não há sessão ativa.');
    }
    req.session.destroy((sessionError) => {
      if (sessionError) return error(res, 500, 'INTERNAL_ERROR', 'Erro ao encerrar a sessão.');
      res.clearCookie('connect.sid');
      return res.status(200).json({ data: { loggedOut: true } });
    });
  }
}

export default new ApiAuthController();
