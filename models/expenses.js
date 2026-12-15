const defineExpenses = (sequelize, DataTypes) => {
  const Expenses = sequelize.define(
    "Expenses",
    {
      expenseId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      expenseCodeId: {
        type: DataTypes.INTEGER,
        references: { model: "ExpenseCodes", key: "expenseCodeId" },
      },
      supplierId: {
        type: DataTypes.INTEGER,
        references: { model: "Suppliers", key: "supplierId" },
      },
      clientId: {
        type: DataTypes.INTEGER,
        references: { model: "Clients", key: "clientId" },
      },
      unitId: {
        type: DataTypes.INTEGER,
        references: { model: "Units", key: "unitId" },
      },
      tdsId: {
        type: DataTypes.INTEGER,
        references: { model: "Tds", key: "tdsId" },
      },
      amount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      GSTType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      GSTPercentage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      GSTAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tdsSection: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tdsPercentage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      TDSAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      payAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      expenseFile: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      docNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      docDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isChargableToClient: {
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

  Expenses.associate = (models) => {
    Expenses.hasMany(models.ExpensesDetail, {
      foreignKey: "expenseId",
      as: "expensesDetails",
    });
    Expenses.belongsTo(models.ExpenseCode, {
      foreignKey: "expenseCodeId",
      as: "expenseCodeDetail",
    });
    Expenses.belongsTo(models.Supplier, {
      foreignKey: "supplierId",
      as: "supplierDetail",
    });
    Expenses.belongsTo(models.Client, {
      foreignKey: "clientId",
      as: "clientDetail",
    });
    Expenses.belongsTo(models.Tds, {
      foreignKey: "tdsId",
      as: "tdsDetail",
    });
    Expenses.belongsTo(models.Unit, {
      foreignKey: "unitId",
      as: "unitDetail",
    });
    Expenses.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Expenses.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Expenses;
};
module.exports = defineExpenses;
