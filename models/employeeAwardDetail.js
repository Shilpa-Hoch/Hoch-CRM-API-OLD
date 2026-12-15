const defineEmployeeAward = (sequelize, DataTypes) => {
  const EmployeeAward = sequelize.define(
    "EmployeeAward",
    {
      employeeAwardId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      awardId: {
        type: DataTypes.INTEGER,
        references: { model: "AwardMasters", key: "awardId" },
      },
      employeeId: {
        type: DataTypes.STRING,
        references: { model: "Employees", key: "employeeId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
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
  EmployeeAward.associate = (models) => {
    EmployeeAward.belongsTo(models.Employee, {
      foreignKey: "employeeId",
      as: "employeeDetails",
    });

    EmployeeAward.belongsTo(models.AwardMaster, {
      foreignKey: "awardId",
      as: "employeeAwardDetail",
    });

    EmployeeAward.hasMany(models.AwardMaster, {
      foreignKey: "awardId",
      as: "employeeAwardsDetails",
    });
  };
  return EmployeeAward;
};
module.exports = defineEmployeeAward;
