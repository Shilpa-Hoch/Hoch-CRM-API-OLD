const defineEmployeeSalary = (sequelize, DataTypes) => {
  const EmployeeSalary = sequelize.define(
    "EmployeeSalary",
    {
      employeeSalaryId: {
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
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      year: {
        type: DataTypes.STRING,
      },
      month: {
        type: DataTypes.STRING,
      },
      salaryAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      debitAmountTotal: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      payAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      workingDays: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      leavePolicy: {
        //monthly/yearly
        type: DataTypes.STRING,
        allowNull: true,
      },
      unpaidLeaveDays: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      paidDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      salaryDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      isPaid: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      regeneratedDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isRegenerated: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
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

  EmployeeSalary.associate = (models) => {
    EmployeeSalary.hasMany(models.EmployeeSalaryDetail, {
      foreignKey: "employeeSalaryId",
      as: "employeeSalaryDetails",
    });
    EmployeeSalary.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return EmployeeSalary;
};

module.exports = defineEmployeeSalary;
