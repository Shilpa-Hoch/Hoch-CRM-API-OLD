const defineMeetingUser = (sequelize, DataTypes) => {
  const MeetingUser = sequelize.define(
    "MeetingUser",
    {
      meetingUserId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      eventId: {
        type: DataTypes.INTEGER,
        references: { model: "Events", key: "eventId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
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
  MeetingUser.associate = (models) => {
    MeetingUser.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    MeetingUser.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    MeetingUser.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return MeetingUser;
};
module.exports = defineMeetingUser;
