const defineEmployeeBankDetail = (sequelize, DataTypes) => {
  const EmployeeBankDetail = sequelize.define(
    "EmployeeBankDetail",
    {
      employeeId: {
        type: DataTypes.STRING,
        references: { model: "Employees", key: "employeeId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      bankName: {
        type: DataTypes.STRING,
      },
      accountNo: {
        type: DataTypes.STRING,
      },
      ifscCode: {
        type: DataTypes.STRING,
      },
      panNo: {
        type: DataTypes.STRING,
      },
      upiId: {
        type: DataTypes.STRING,
      },
      bankDocument: {
        type: DataTypes.STRING,
      },
      adharCardFront: {
        type: DataTypes.STRING,
      },
      adharCardBack: {
        type: DataTypes.STRING,
      },
      panCard: {
        type: DataTypes.STRING,
      },
      bankHolderName: {
        type: DataTypes.STRING,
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

  return EmployeeBankDetail;
};

module.exports = defineEmployeeBankDetail;
