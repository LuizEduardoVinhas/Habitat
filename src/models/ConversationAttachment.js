import { DataTypes, Model } from 'sequelize';

class ConversationAttachment extends Model {
  static init(sequelize) {
    return super.init({
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      message_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
      },
      storage_name: {
        type: DataTypes.STRING(80),
        allowNull: false,
        unique: true,
      },
      original_filename: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      mime_type: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      size_bytes: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    }, {
      sequelize,
      modelName: 'ConversationAttachment',
      tableName: 'conversation_attachments',
      timestamps: true,
    });
  }

  static associate(models) {
    ConversationAttachment.belongsTo(models.ConversationMessage, { foreignKey: 'message_id', as: 'message' });
  }
}

export default ConversationAttachment;
