import { DataTypes, Model } from 'sequelize';

class ConversationParticipant extends Model {
  static init(sequelize) {
    return super.init({
      conversation_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        validate: { isIn: [['STUDENT', 'TEACHER', 'GUARDIAN']] },
      },
    }, {
      sequelize,
      modelName: 'ConversationParticipant',
      tableName: 'conversation_participants',
      timestamps: true,
    });
  }

  static associate(models) {
    ConversationParticipant.belongsTo(models.Conversation, { foreignKey: 'conversation_id', as: 'conversation' });
    ConversationParticipant.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  }
}

export default ConversationParticipant;
