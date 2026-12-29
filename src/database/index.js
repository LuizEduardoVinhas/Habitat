import sequelize from '../config/database.js';

import User from '../models/User.js';
import Profile from '../models/Profile.js';
import SubjectArea from '../models/SubjectArea.js';
import Appointment from '../models/Appointment.js';
import ResearchBlock from '../models/ResearchBlock.js';
import Material from '../models/Material.js';
import Submission from '../models/Submission.js';
import Session from '../models/Session.js';
import GuardianStudent from '../models/GuardianStudent.js';
import Conversation from '../models/Conversation.js';
import ConversationParticipant from '../models/ConversationParticipant.js';
import ConversationMessage from '../models/ConversationMessage.js';
import ConversationAttachment from '../models/ConversationAttachment.js';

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

const databaseReady = (async () => {
  try {
    await sequelize.authenticate();

    const tables = await sequelize.getQueryInterface().showAllTables();
    const tableNames = new Set(tables.map((table) => typeof table === 'string' ? table : table.tableName));
    const requiredTables = [
      'SequelizeMeta',
      'users',
      'profiles',
      'subject_areas',
      'appointments',
      'research_blocks',
      'materials',
      'submissions',
      'sessions',
      'guardian_students',
      'conversations',
      'conversation_participants',
      'conversation_messages',
      'conversation_attachments',
    ];
    if (sequelize.getDialect() === 'postgres') requiredTables.push('rag_document_chunks');
    const missingTables = requiredTables.filter((table) => !tableNames.has(table));
    if (missingTables.length) {
      throw new Error('O banco não possui migrations aplicadas. Execute "npm run db:migrate" antes de iniciar o servidor.');
    }

    models.forEach((model) => model.init(sequelize));
    models.forEach((model) => {
      if (model.associate) model.associate(sequelize.models);
    });

    console.log(`✅ Banco de Dados conectado (${sequelize.getDialect()}) com migrations aplicadas.`);
  } catch (error) {
    if (error.message?.includes('npm run db:migrate')) throw error;
    console.error('❌ Erro crítico ao inicializar o banco de dados:', error.message);
    throw error;
  }
})();

export default databaseReady;
