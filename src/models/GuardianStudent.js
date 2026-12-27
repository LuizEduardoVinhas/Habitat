import { DataTypes, Model } from 'sequelize';

class GuardianStudent extends Model {
  static init(sequelize) {
    return super.init({
      guardian_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
      },
      student_id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
      },
    }, {
      sequelize,
      modelName: 'GuardianStudent',
      tableName: 'guardian_students',
      timestamps: true,
      underscored: true,
    });
  }

  static associate(models) {
    GuardianStudent.belongsTo(models.User, { foreignKey: 'guardian_id', as: 'guardian' });
    GuardianStudent.belongsTo(models.User, { foreignKey: 'student_id', as: 'student' });
  }
}

export default GuardianStudent;
