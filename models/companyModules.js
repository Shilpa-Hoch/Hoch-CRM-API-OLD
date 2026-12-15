const defineCompanyModule = (sequelize, DataTypes) => {
  const CompanyModule = sequelize.define(
    "CompanyModule",
    {
      companyModuleId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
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

  CompanyModule.associate = (models) => {
    CompanyModule.belongsTo(models.FormMaster, {
      foreignKey: "roleId",
      as: "moduleDetail",
    });
    CompanyModule.hasMany(models.EmployeeModule, {
      foreignKey: "companyModuleId",
      as: "employeeModules",
    });
    CompanyModule.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    CompanyModule.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CompanyModule.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return CompanyModule;
};

module.exports = defineCompanyModule;
