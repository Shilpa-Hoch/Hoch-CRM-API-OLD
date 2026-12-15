const defineRegularizeHolidayLeave = (sequelize, DataTypes) => {
  const RegularizeHolidayLeave = sequelize.define(
    "RegularizeHolidayLeave",
    {
      regularizedHolidayLeaveId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      leaveId: {
        type: DataTypes.INTEGER,
        references: { model: "Leaves", key: "leaveId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      leaveDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      totalLeaveDays: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isLeaveAccepted: {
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

  RegularizeHolidayLeave.associate = (models) => {
    RegularizeHolidayLeave.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    RegularizeHolidayLeave.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    RegularizeHolidayLeave.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };

  return RegularizeHolidayLeave;
};

module.exports = defineRegularizeHolidayLeave;
