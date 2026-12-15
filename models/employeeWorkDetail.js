const defineEmployeeWorkDetail = (sequelize, DataTypes) => {
  const EmployeeWorkDetail = sequelize.define(
    "EmployeeWorkDetail",
    {
      employeeWorkId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      employeeId: {
        type: DataTypes.STRING,
        references: { model: "Employees", key: "employeeId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      isShiftEndNextDay: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSandwichLeave: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      workingHr: {
        type: DataTypes.STRING,
      },
      breakHr: {
        type: DataTypes.STRING,
      },
      shiftStartTime: {
        type: DataTypes.DATE,
      },
      graceTime: {
        type: DataTypes.STRING,
      },
      monthlyLateMarkAllow: {
        type: DataTypes.STRING,
      },
      isLateMark: {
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

  return EmployeeWorkDetail;
};

module.exports = defineEmployeeWorkDetail;
