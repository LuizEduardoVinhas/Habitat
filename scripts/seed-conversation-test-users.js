import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sequelize from '../src/config/database.js';
import GuardianStudent from '../src/models/GuardianStudent.js';
import Profile from '../src/models/Profile.js';
import User from '../src/models/User.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envPath = path.join(root, '.env');
const passwordKeys = [
  'CONVERSATION_TEST_TEACHER_PASSWORD',
  'CONVERSATION_TEST_STUDENT_PASSWORD',
  'CONVERSATION_TEST_GUARDIAN_PASSWORD',
  'CONVERSATION_TEST_UNLINKED_GUARDIAN_PASSWORD',
  'CONVERSATION_TEST_OUTSIDER_STUDENT_PASSWORD',
];

const accounts = [
  { key: 'TEACHER', email: 'conversation.teacher@example.invalid', role: 'TEACHER', fullName: 'Professora de teste de conversas' },
  { key: 'STUDENT', email: 'conversation.student@example.invalid', role: 'STUDENT', fullName: 'Aluno de teste de conversas' },
  { key: 'GUARDIAN', email: 'conversation.guardian@example.invalid', role: 'GUARDIAN', fullName: 'Responsável vinculado de teste' },
  { key: 'UNLINKED_GUARDIAN', email: 'conversation.unlinked-guardian@example.invalid', role: 'GUARDIAN', fullName: 'Responsável não vinculado de teste' },
  { key: 'OUTSIDER_STUDENT', email: 'conversation.outsider-student@example.invalid', role: 'STUDENT', fullName: 'Aluno não participante de teste' },
];

function assertLocalTarget() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Este seed só pode rodar com NODE_ENV=development.');
  }
  if (process.env.ENABLE_LOCAL_CONVERSATION_TEST_SEED !== 'true') {
    throw new Error('Habilite ENABLE_LOCAL_CONVERSATION_TEST_SEED=true somente no .env local para executar este seed.');
  }

  let url;
  try {
    url = new URL(process.env.DATABASE_URL || '');
  } catch {
    throw new Error('DATABASE_URL precisa apontar para o PostgreSQL local em localhost:15432.');
  }
  const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)
    || !localHosts.has(url.hostname)
    || url.port !== '15432'
    || url.pathname !== '/habitat') {
    throw new Error('Seed bloqueado: o destino precisa ser o banco habitat em localhost:15432.');
  }
  if (sequelize.getDialect() !== 'postgres') {
    throw new Error('Seed bloqueado: o destino precisa usar PostgreSQL.');
  }
}

function getOrCreatePasswords() {
  const existing = passwordKeys.map((key) => process.env[key] || '');
  const present = existing.filter(Boolean).length;
  if (present > 0 && present < passwordKeys.length) {
    throw new Error('As cinco variáveis CONVERSATION_TEST_*_PASSWORD precisam estar definidas juntas no .env local.');
  }

  const passwords = present === passwordKeys.length
    ? existing
    : passwordKeys.map(() => crypto.randomBytes(24).toString('base64url'));

  if (passwords.some((password) => password.length < 8 || password.length > 72)) {
    throw new Error('Cada senha de teste local deve ter de 8 a 72 caracteres.');
  }

  if (present === 0) {
    fs.appendFileSync(
      envPath,
      `\n# Senhas aleatórias locais para os usuários de teste de conversas; não versionar.\n${passwordKeys
        .map((key, index) => `${key}=${passwords[index]}`)
        .join('\n')}\n`,
      { mode: 0o600 },
    );
    passwordKeys.forEach((key, index) => {
      process.env[key] = passwords[index];
    });
  }

  return passwords;
}

function rollback(transaction) {
  if (!transaction || transaction.finished) return Promise.resolve();
  return transaction.rollback();
}

async function seedConversationTestUsers() {
  assertLocalTarget();
  const passwords = getOrCreatePasswords();
  const { default: databaseReady } = await import('../src/database/index.js');
  await databaseReady;

  const transaction = await User.sequelize.transaction();
  let created = 0;
  let existing = 0;
  const users = new Map();

  try {
    for (const [index, account] of accounts.entries()) {
      const password = passwords[index];
      let user = await User.findOne({ where: { email: account.email }, transaction });

      if (user) {
        if (user.role !== account.role || !(await user.checkPassword(password))) {
          throw new Error(`A conta de teste ${account.email} já existe com papel ou senha diferente; nenhuma credencial foi alterada.`);
        }
        existing += 1;
      } else {
        user = await User.create({
          email: account.email,
          password,
          role: account.role,
        }, { transaction });
        created += 1;
      }

      const [profile] = await Profile.findOrCreate({
        where: { user_id: user.id },
        defaults: { user_id: user.id, full_name: account.fullName },
        transaction,
      });
      if (!profile) throw new Error(`Não foi possível preparar o perfil de ${account.email}.`);
      users.set(account.key, user);
    }

    await GuardianStudent.findOrCreate({
      where: {
        guardian_id: users.get('GUARDIAN').id,
        student_id: users.get('STUDENT').id,
      },
      defaults: {
        guardian_id: users.get('GUARDIAN').id,
        student_id: users.get('STUDENT').id,
      },
      transaction,
    });
    await transaction.commit();

    console.log(`Seed local concluído: ${created} usuário(s) criado(s), ${existing} já existente(s); vínculo do responsável verificado.`);
    console.log('Identidades Bruno configuradas com e-mails @example.invalid; senhas mantidas somente no .env local ignorado pelo Git.');
  } catch (error) {
    await rollback(transaction);
    throw error;
  }
}

try {
  await seedConversationTestUsers();
} catch (error) {
  console.error(`Seed de usuários de conversa não executado: ${error.message}`);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
