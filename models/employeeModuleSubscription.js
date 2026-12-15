const defineEmployeeModule = (sequelize, DataTypes) => {
  const EmployeeModule = sequelize.define(
    "EmployeeModule",
    {
      employeeModuleId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyModuleId: {
        type: DataTypes.INTEGER,
        references: { model: "CompanyModules", key: "companyModuleId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      roleId: {
        type: DataTypes.INTEGER,
        references: { model: "FormMasters", key: "roleId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      isFreeTrial: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      startDate: {
        type: DataTypes.DATE,
      },
      endDate: {
        type: DataTypes.DATE,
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

  EmployeeModule.associate = (models) => {
    EmployeeModule.belongsTo(models.FormMaster, {
      foreignKey: "roleId",
      as: "moduleDetail",
    });
    EmployeeModule.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    EmployeeModule.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    EmployeeModule.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    EmployeeModule.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return EmployeeModule;
};

module.exports = defineEmployeeModule;
