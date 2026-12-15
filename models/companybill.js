const defineCompanyBill = (sequelize, DataTypes) => {
  const CompanyBill = sequelize.define(
    "CompanyBill",
    {
      companyBillId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      billTermsAndConditionId: {
        type: DataTypes.INTEGER,
        references: {
          model: "BillTermsAndConditions",
          key: "billTermsAndConditionId",
        },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      totalAmount: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      payAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      month: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      cgstAmt: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      sgstAmt: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      igstAmt: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      dueDate: {
        type: DataTypes.DATE,
      },
      paymentStatus: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      paymentDate: {
        type: DataTypes.DATE,
      },
      isManuallyUpdatePaymentStatus: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      updatePaymentStatusUniqueId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      updatePaymentStatusReason: {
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

  CompanyBill.associate = (models) => {
    CompanyBill.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    CompanyBill.hasMany(models.Order, {
      foreignKey: "companyBillId",
      as: "orderDetails",
    });

    CompanyBill.hasMany(models.CompanyBillHistoryNew, {
      foreignKey: "companyBillId",
      as: "companyBillHistoriesNew",
    });
    CompanyBill.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CompanyBill.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return CompanyBill;
};

module.exports = defineCompanyBill;
