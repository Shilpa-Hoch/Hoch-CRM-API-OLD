const defineEmployeeDSR = (sequelize, DataTypes) => {
  const EmployeeDSR = sequelize.define(
    "EmployeeDSR",
    {
      employeeDSRId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      projectId: {
        type: DataTypes.STRING,
        references: { model: "Projects", key: "projectId" },
      },
      taskName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      taskDescription: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      date: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      startTime: {
        type: DataTypes.DATE,
      },
      endTime: {
        type: DataTypes.DATE,
      },
      timeSummary: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the createdBy column
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the updatedBy column
      },
    },
    {
      timestamps: true,
    }
  );

  EmployeeDSR.associate = (models) => {
    EmployeeDSR.belongsTo(models.Project, {
      foreignKey: "projectId",
      as: "projectDetail",
    });
    EmployeeDSR.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    EmployeeDSR.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    EmployeeDSR.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    EmployeeDSR.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return EmployeeDSR;
};

module.exports = defineEmployeeDSR;
