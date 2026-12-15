const defineAwardMaster = (sequelize, DataTypes) => {
  const AwardMaster = sequelize.define(
    "AwardMaster",
    {
      awardId: {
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
      icon: {
        type: DataTypes.STRING,
        allowNull: true,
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
  AwardMaster.associate = (models) => {
    // AwardMaster.hasMany(models.EmployeeLanguageDetail, {
    //   foreignKey: "languageId",
    //   as: "employeeLanguageDetail",
    // });
  };
  return AwardMaster;
};
module.exports = defineAwardMaster;
