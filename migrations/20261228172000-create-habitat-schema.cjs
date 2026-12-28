'use strict';

const { DataTypes } = require('sequelize');

const now = { allowNull: false, type: DataTypes.DATE, defaultValue: DataTypes.NOW };

module.exports = {
  async up(queryInterface, Sequelize) {
    const dialect = queryInterface.sequelize.getDialect();

    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      password: { type: Sequelize.STRING(255), allowNull: false },
      role: { type: Sequelize.ENUM('STUDENT', 'TEACHER', 'GUARDIAN'), allowNull: false, defaultValue: 'STUDENT' },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('profiles', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      user_id: { type: Sequelize.UUID, allowNull: false, unique: true, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      full_name: { type: Sequelize.STRING(255), allowNull: false },
      phone: { type: Sequelize.STRING(50), allowNull: true },
      guardian_name: { type: Sequelize.STRING(255), allowNull: true },
      guardian_phone: { type: Sequelize.STRING(50), allowNull: true },
      guardian_relationship: { type: Sequelize.STRING(80), allowNull: true },
      special_needs_notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('subject_areas', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      code: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      name: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      color_hex: { type: Sequelize.STRING(20), allowNull: true },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('appointments', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      student_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      subject_area_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'subject_areas', key: 'id' }, onDelete: 'CASCADE' },
      start_time: { type: Sequelize.DATE, allowNull: false },
      end_time: { type: Sequelize.DATE, allowNull: false },
      status: { type: Sequelize.ENUM('PENDING', 'CONFIRMED', 'CANCELLED'), allowNull: false, defaultValue: 'PENDING' },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('research_blocks', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      teacher_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      start_time: { type: Sequelize.DATE, allowNull: false },
      end_time: { type: Sequelize.DATE, allowNull: false },
      reason: { type: Sequelize.STRING(200), allowNull: false, defaultValue: 'Pesquisa Científica UFPE' },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('materials', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      subject_area_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'subject_areas', key: 'id' }, onDelete: 'CASCADE' },
      title: { type: Sequelize.STRING(160), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      file_url: { type: Sequelize.STRING(500), allowNull: false },
      target_student_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      rag_status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'NOT_INDEXED' },
      rag_error: { type: Sequelize.TEXT, allowNull: true },
      rag_chunks: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('submissions', {
      id: { type: Sequelize.UUID, primaryKey: true, allowNull: false },
      student_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      teacher_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      title: { type: Sequelize.STRING(160), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      file_name: { type: Sequelize.STRING(255), allowNull: false },
      original_filename: { type: Sequelize.STRING(255), allowNull: false },
      mime_type: { type: Sequelize.STRING(100), allowNull: false },
      status: { type: Sequelize.ENUM('PENDING', 'REVIEWED'), allowNull: false, defaultValue: 'PENDING' },
      teacher_response: { type: Sequelize.TEXT, allowNull: true },
      reviewed_at: { type: Sequelize.DATE, allowNull: true },
      created_at: now,
      updated_at: now,
    });

    await queryInterface.createTable('sessions', {
      sid: { type: Sequelize.STRING(128), primaryKey: true, allowNull: false },
      data: { type: Sequelize.TEXT, allowNull: false },
      expires_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.createTable('guardian_students', {
      guardian_id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      student_id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      created_at: now,
      updated_at: now,
    });

    if (dialect === 'postgres') {
      await queryInterface.sequelize.query('CREATE EXTENSION IF NOT EXISTS vector');
      await queryInterface.sequelize.query(`
        CREATE TABLE IF NOT EXISTS rag_document_chunks (
          id BIGSERIAL PRIMARY KEY,
          material_id UUID NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
          subject_area_id UUID NOT NULL REFERENCES subject_areas(id) ON DELETE CASCADE,
          target_student_id UUID REFERENCES users(id) ON DELETE CASCADE,
          title VARCHAR(160) NOT NULL,
          content TEXT NOT NULL,
          page_number INTEGER,
          embedding VECTOR(1536) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS rag_document_chunks_material_idx ON rag_document_chunks (material_id)');
      await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS rag_document_chunks_student_idx ON rag_document_chunks (target_student_id)');
      await queryInterface.sequelize.query('CREATE INDEX IF NOT EXISTS rag_document_chunks_embedding_idx ON rag_document_chunks USING hnsw (embedding vector_cosine_ops)');
    }

    const timestamp = new Date();
    await queryInterface.bulkInsert('subject_areas', [
      { id: '10000000-0000-4000-8000-000000000001', code: 'NATURAL_SCIENCES', name: 'Ciências da Natureza', color_hex: '#2E5A44', created_at: timestamp, updated_at: timestamp },
      { id: '10000000-0000-4000-8000-000000000002', code: 'LANGUAGES', name: 'Linguagens', color_hex: '#1E3A5F', created_at: timestamp, updated_at: timestamp },
      { id: '10000000-0000-4000-8000-000000000003', code: 'HUMAN_SCIENCES', name: 'Ciências Humanas', color_hex: '#A0522D', created_at: timestamp, updated_at: timestamp },
    ], { ignoreDuplicates: true });
  },

  async down(queryInterface) {
    const dialect = queryInterface.sequelize.getDialect();
    if (dialect === 'postgres') await queryInterface.dropTable('rag_document_chunks');
    await queryInterface.dropTable('guardian_students');
    await queryInterface.dropTable('sessions');
    await queryInterface.dropTable('submissions');
    await queryInterface.dropTable('materials');
    await queryInterface.dropTable('research_blocks');
    await queryInterface.dropTable('appointments');
    await queryInterface.dropTable('subject_areas');
    await queryInterface.dropTable('profiles');
    await queryInterface.dropTable('users');
  },
};
