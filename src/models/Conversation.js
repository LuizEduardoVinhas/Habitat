import { DataTypes, Model } from 'sequelize';

class Conversation extends Model {
  static init(sequelize) {
    return super.init({
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      student_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      teacher_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
    }, {
      sequelize,
      modelName: 'Conversation',
      tableName: 'conversations',
      timestamps: true,
    });
  }

  static associate(models) {
    Conversation.belongsTo(models.User, { foreignKey: 'student_id', as: 'student' });
    Conversation.belongsTo(models.User, { foreignKey: 'teacher_id', as: 'teacher' });
    Conversation.hasMany(models.ConversationParticipant, { foreignKey: 'conversation_id', as: 'participants' });
    Conversation.hasMany(models.ConversationMessage, { foreignKey: 'conversation_id', as: 'messages' });
  }
}

export default Conversation;
