const defineEmployeeSalaryPackage = (sequelize, DataTypes) => {
  const EmployeeSalaryPackage = sequelize.define(
    "EmployeeSalaryPackage",
    {
      employeeSalaryPackageId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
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
      startDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      endDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isPaid: {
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

  EmployeeSalaryPackage.associate = (models) => {
    EmployeeSalaryPackage.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    EmployeeSalaryPackage.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    EmployeeSalaryPackage.hasMany(models.EmployeeSalary, {
      foreignKey: "employeeSalaryPackageId",
      as: "employeeSalaryDetails",
    });
    EmployeeSalaryPackage.hasMany(models.EmployeeSalaryCreditAllowance, {
      foreignKey: "employeeSalaryPackageId",
      as: "employeeSalaryCreditAllowanceDetails",
    });
    EmployeeSalaryPackage.hasMany(models.EmployeeSalaryDebitAllowance, {
      foreignKey: "employeeSalaryPackageId",
      as: "employeeSalaryDebitAllowanceDetails",
    });
    EmployeeSalaryPackage.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    EmployeeSalaryPackage.hasOne(models.Employee, {
      foreignKey: "userId",
      sourceKey: "userId",
      as: "employeeDetails",
    });
  };
  return EmployeeSalaryPackage;
};

module.exports = defineEmployeeSalaryPackage;
