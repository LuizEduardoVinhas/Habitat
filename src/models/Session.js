import { DataTypes, Model } from 'sequelize';

class Session extends Model {
  static init(sequelize) {
    return super.init({
      sid: {
        type: DataTypes.STRING(128),
        primaryKey: true,
      },
      data: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      expires_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
    }, {
      sequelize,
      modelName: 'Session',
      tableName: 'sessions',
      timestamps: false,
      underscored: true,
    });
  }
}

export default Session;
