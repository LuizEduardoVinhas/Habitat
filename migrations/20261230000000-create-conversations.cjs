'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const { DataTypes } = Sequelize;

    await queryInterface.addIndex('guardian_students', ['student_id'], {
      name: 'guardian_students_student_id_idx',
    });

    await queryInterface.createTable('conversations', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      student_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      teacher_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('conversations', ['student_id', 'teacher_id'], {
      unique: true,
      name: 'conversations_student_teacher_unique',
    });

    await queryInterface.createTable('conversation_participants', {
      conversation_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: 'conversations', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      role: { type: DataTypes.STRING(20), allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('conversation_participants', ['user_id', 'conversation_id'], {
      name: 'conversation_participants_user_conversation_idx',
    });

    await queryInterface.createTable('conversation_messages', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      conversation_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'conversations', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      sender_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      body: { type: DataTypes.TEXT, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
    await queryInterface.addIndex('conversation_messages', ['conversation_id', 'created_at'], {
      name: 'conversation_messages_conversation_created_idx',
    });

    await queryInterface.createTable('conversation_attachments', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      message_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: { model: 'conversation_messages', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      storage_name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      original_filename: { type: DataTypes.STRING(255), allowNull: false },
      mime_type: { type: DataTypes.STRING(100), allowNull: false },
      size_bytes: { type: DataTypes.INTEGER, allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('conversation_attachments');
    await queryInterface.dropTable('conversation_messages');
    await queryInterface.dropTable('conversation_participants');
    await queryInterface.dropTable('conversations');
    await queryInterface.removeIndex('guardian_students', 'guardian_students_student_id_idx');
  },
};
