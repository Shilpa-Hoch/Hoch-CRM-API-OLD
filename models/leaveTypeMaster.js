const defineLeaveTypeMaster = (sequelize, DataTypes) => {
  const LeaveTypeMaster = sequelize.define(
    "LeaveTypeMaster",
    {
      leaveTypeId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      days: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isLateLeaveMinusInSalary: {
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

  return LeaveTypeMaster;
};

module.exports = defineLeaveTypeMaster;
