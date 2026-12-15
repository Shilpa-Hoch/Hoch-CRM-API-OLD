const defineEmployeeLanguageDetail = (sequelize, DataTypes) => {
  const EmployeeLanguageDetail = sequelize.define(
    "EmployeeLanguageDetail",
    {
      employeeId: {
        type: DataTypes.STRING,
        references: { model: "Employees", key: "employeeId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      languageId: {
        type: DataTypes.INTEGER,
        references: { model: "LanguageMasters", key: "languageId" },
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
  EmployeeLanguageDetail.associate = (models) => {
    EmployeeLanguageDetail.belongsTo(models.LanguageMaster, {
      foreignKey: "languageId",
      as: "languageDetail",
    });
  };
  return EmployeeLanguageDetail;
};
module.exports = defineEmployeeLanguageDetail;
