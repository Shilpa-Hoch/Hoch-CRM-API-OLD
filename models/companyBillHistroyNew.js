const defineCompanyBillHistoryNew = (sequelize, DataTypes) => {
  const CompanyBillHistoryNew = sequelize.define(
    "CompanyBillHistoryNew",
    {
      companyBillHistoryId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyBillId: {
        type: DataTypes.INTEGER,
        references: { model: "CompanyBills", key: "companyBillId" },
      },
      roleId: {
        type: DataTypes.INTEGER,
        references: { model: "FormMasters", key: "roleId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      month: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      days: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      totalAmount: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      startDate: {
        type: DataTypes.DATE,
      },
      endDate: {
        type: DataTypes.DATE,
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

  CompanyBillHistoryNew.associate = (models) => {
    CompanyBillHistoryNew.belongsTo(models.FormMaster, {
      foreignKey: "roleId",
      as: "moduleDetail",
    });
    CompanyBillHistoryNew.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    CompanyBillHistoryNew.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    CompanyBillHistoryNew.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CompanyBillHistoryNew.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return CompanyBillHistoryNew;
};

module.exports = defineCompanyBillHistoryNew;
