const defineEmployeeSalaryCreditAllowance = (sequelize, DataTypes) => {
  const EmployeeSalaryCreditAllowance = sequelize.define(
    "EmployeeSalaryCreditAllowance",
    {
      employeeSalaryCreditAllowanceId: {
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
      creditAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      salaryCreditMasterId: {
        type: DataTypes.INTEGER,
        references: {
          model: "SalaryCreditMasters",
          key: "salaryCreditMasterId",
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

  EmployeeSalaryCreditAllowance.associate = (models) => {};
  return EmployeeSalaryCreditAllowance;
};

module.exports = defineEmployeeSalaryCreditAllowance;
