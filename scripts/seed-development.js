import databaseReady from '../src/database/index.js';
import User from '../src/models/User.js';
import Profile from '../src/models/Profile.js';

async function seedDevelopment() {
  const email = String(process.env.DEVELOPMENT_SEED_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.DEVELOPMENT_SEED_PASSWORD || '');
  const role = String(process.env.DEVELOPMENT_SEED_ROLE || '').toUpperCase();
  const fullName = String(process.env.DEVELOPMENT_SEED_FULL_NAME || '').trim();

  if (!email || !password || !role || !fullName) {
    throw new Error('Defina DEVELOPMENT_SEED_EMAIL, DEVELOPMENT_SEED_PASSWORD, DEVELOPMENT_SEED_ROLE e DEVELOPMENT_SEED_FULL_NAME para executar o seed explícito.');
  }
  if (!['STUDENT', 'TEACHER', 'GUARDIAN'].includes(role)) {
    throw new Error('DEVELOPMENT_SEED_ROLE deve ser STUDENT, TEACHER ou GUARDIAN.');
  }
  if (password.length < 8 || password.length > 72) {
    throw new Error('DEVELOPMENT_SEED_PASSWORD deve ter entre 8 e 72 caracteres.');
  }

  const existing = await User.findOne({ where: { email } });
  if (existing) throw new Error('O e-mail do seed já está cadastrado. Nenhuma conta foi alterada.');

  const transaction = await User.sequelize.transaction();
  try {
    const user = await User.create({ email, password, role }, { transaction });
    await Profile.create({ user_id: user.id, full_name: fullName }, { transaction });
    await transaction.commit();
    console.log(`Conta de desenvolvimento criada para ${email}.`);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

try {
  await databaseReady;
  await seedDevelopment();
} catch (error) {
  console.error(`Seed de desenvolvimento não executado: ${error.message}`);
  process.exitCode = 1;
} finally {
  await User.sequelize?.close();
}
