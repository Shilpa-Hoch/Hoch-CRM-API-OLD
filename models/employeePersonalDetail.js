const defineEmployeePersonalDetail = (sequelize, DataTypes) => {
  const EmployeePersonalDetail = sequelize.define(
    "EmployeePersonalDetail",
    {
      employeeId: {
        type: DataTypes.STRING,
        references: { model: "Employees", key: "employeeId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      nationality: {
        type: DataTypes.STRING,
      },
      religion: {
        type: DataTypes.STRING,
      },
      maritalStatus: {
        type: DataTypes.STRING,
      },
      passportNumber: {
        type: DataTypes.STRING,
      },
      emergencyContactNo: {
        type: DataTypes.STRING,
      },
      birthDate: {
        type: DataTypes.DATE,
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

  return EmployeePersonalDetail;
};
module.exports = defineEmployeePersonalDetail;
