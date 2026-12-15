const defineAttendance = (sequelize, DataTypes) => {
  const Attendance = sequelize.define(
    "Attendance",
    {
      attendanceId: {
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
      loginTime: {
        type: DataTypes.DATE,
      },
      logoutTime: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      lunchInTime: {
        type: DataTypes.DATE,
      },
      lunchOutTime: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isLate: {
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

  Attendance.associate = (models) => {
    Attendance.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };

  return Attendance;
};
module.exports = defineAttendance;
