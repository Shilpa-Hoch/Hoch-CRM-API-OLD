const defineExpenseCode = (sequelize, DataTypes) => {
  const ExpenseCode = sequelize.define(
    "ExpenseCode",
    {
      expenseCodeId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      expenseName: {
        type: DataTypes.STRING,
        allowNull: false,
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

  ExpenseCode.associate = (models) => {};
  return ExpenseCode;
};

module.exports = defineExpenseCode;
