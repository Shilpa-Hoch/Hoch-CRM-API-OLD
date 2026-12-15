const defineEmployeeSalaryDebitAllowance = (sequelize, DataTypes) => {
  const EmployeeSalaryDebitAllowance = sequelize.define(
    "EmployeeSalaryDebitAllowance",
    {
      employeeSalaryDebitAllowanceId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      employeeSalaryPackageId: {
        type: DataTypes.INTEGER,
        references: {
          model: "EmployeeSalaryPackages",
          key: "employeeSalaryPackageId",
        },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      percentage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      amount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      debitAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      salaryDebitMasterId: {
        type: DataTypes.INTEGER,
        references: {
          model: "SalaryDebitMasters",
          key: "salaryDebitMasterId",
        },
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

  EmployeeSalaryDebitAllowance.associate = (models) => {};
  return EmployeeSalaryDebitAllowance;
};

module.exports = defineEmployeeSalaryDebitAllowance;
