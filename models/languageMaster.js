const defineLanguageMaster = (sequelize, DataTypes) => {
  const LanguageMaster = sequelize.define(
    "LanguageMaster",
    {
      languageId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
    },
    {
      timestamps: true,
    }
  );
  LanguageMaster.associate = (models) => {
    LanguageMaster.hasMany(models.EmployeeLanguageDetail, {
      foreignKey: "languageId",
      as: "employeeLanguageDetail",
    });
  };
  return LanguageMaster;
};
module.exports = defineLanguageMaster;
