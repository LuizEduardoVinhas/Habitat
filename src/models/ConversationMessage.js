import { DataTypes, Model } from 'sequelize';

class ConversationMessage extends Model {
  static init(sequelize) {
    return super.init({
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      conversation_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      sender_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      body: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    }, {
      sequelize,
      modelName: 'ConversationMessage',
      tableName: 'conversation_messages',
      timestamps: true,
    });
  }

  static associate(models) {
    ConversationMessage.belongsTo(models.Conversation, { foreignKey: 'conversation_id', as: 'conversation' });
    ConversationMessage.belongsTo(models.User, { foreignKey: 'sender_id', as: 'sender' });
    ConversationMessage.hasOne(models.ConversationAttachment, { foreignKey: 'message_id', as: 'attachment' });
  }
}

export default ConversationMessage;
