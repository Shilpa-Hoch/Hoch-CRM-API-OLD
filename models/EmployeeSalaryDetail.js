const defineEmployeeSalaryDetail = (sequelize, DataTypes) => {
  const EmployeeSalaryDetail = sequelize.define(
    "EmployeeSalaryDetail",
    {
      employeeSalaryDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      employeeSalaryId: {
        type: DataTypes.INTEGER,
        references: {
          model: "EmployeeSalaries",
          key: "employeeSalaryId",
        },
      },
      employeeSalaryCreditAllowanceId: {
        type: DataTypes.INTEGER,
        references: {
          model: "EmployeeSalaryCreditAllowances",
          key: "employeeSalaryCreditAllowanceId",
        },
      },
      employeeSalaryDebitAllowanceId: {
        type: DataTypes.INTEGER,
        references: {
          model: "EmployeeSalaryDebitAllowances",
          key: "employeeSalaryDebitAllowanceId",
        },
      },
      additionalAllowanceId: {
        type: DataTypes.INTEGER,
        references: {
          model: "AdditionalAllowances",
          key: "additionalAllowanceId",
        },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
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
      allowanceType: {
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

  EmployeeSalaryDetail.associate = (models) => {
    EmployeeSalaryDetail.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    EmployeeSalaryDetail.belongsTo(models.EmployeeSalary, {
      foreignKey: "employeeSalaryId",
    });
  };
  return EmployeeSalaryDetail;
};

module.exports = defineEmployeeSalaryDetail;
