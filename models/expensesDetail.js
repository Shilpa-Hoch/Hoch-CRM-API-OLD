const defineExpensesDetail = (sequelize, DataTypes) => {
  const ExpensesDetail = sequelize.define(
    "ExpensesDetail",
    {
      expenseDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      expenseId: {
        type: DataTypes.INTEGER,
        references: { model: "Expenses", key: "expenseId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      tdsId: {
        type: DataTypes.INTEGER,
        references: { model: "Tds", key: "tdsId" },
      },
      tdsSection: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tdsPercentage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      itemName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      amount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      HSCCode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      HSNName: {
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
      TDSAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      payAmount: {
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

  return ExpensesDetail;
};
module.exports = defineExpensesDetail;
