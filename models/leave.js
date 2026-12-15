const defineLeave = (sequelize, DataTypes) => {
  const Leave = sequelize.define(
    "Leave",
    {
      leaveId: {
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
      reportTo: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      managerReason: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      managerApprovedDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      managerApprovedStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending",
      },
      hrUserId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      hrReason: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      hrApprovedDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      hrApprovedStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending",
      },
      adminUserId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      adminReason: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      adminApprovedDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      adminApprovedStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending",
      },
      leaveTypeId: {
        type: DataTypes.INTEGER,
        references: { model: "LeaveTypeMasters", key: "leaveTypeId" },
      },
      fromDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      toDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      isFirstHalf: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSecondHalf: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      totalLeaveDays: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      reason: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      isRegularize: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      regularizeLeaveApprovedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      leaveStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending",
      },
      regularizeStatus: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: "pending",
      },
      isLateLeaveMinusInSalary: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      regularizeReason: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      isAttendanceLeave: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isDSRLeave: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isNormalLeave: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isAutoApprove: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isRegularizedByHoliday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      sandwichLeaveDays: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      leaveAttachment: {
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

  Leave.associate = (models) => {
    Leave.belongsTo(models.LeaveTypeMaster, {
      foreignKey: "leaveTypeId",
      as: "leaveType",
    });
    Leave.hasMany(models.Attendance, {
      foreignKey: "userId",
      sourceKey: "userId",
      as: "attendanceDetail",
    });
    Leave.hasMany(models.EmployeeDSR, {
      foreignKey: "userId",
      sourceKey: "userId",
      as: "dsrDetail",
    });
    Leave.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userName",
    });
    Leave.belongsTo(models.User, {
      foreignKey: "regularizeLeaveApprovedBy",
      as: "regularizeLeaveApprovedByDetail",
    });

    Leave.belongsTo(models.User, {
      foreignKey: "reportTo",
      as: "reportToName",
    });
    Leave.belongsTo(models.User, {
      foreignKey: "hrUserId",
      as: "hrName",
    });
    Leave.belongsTo(models.User, {
      foreignKey: "adminUserId",
      as: "adminName",
    });
    Leave.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    Leave.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };

  return Leave;
};

module.exports = defineLeave;
