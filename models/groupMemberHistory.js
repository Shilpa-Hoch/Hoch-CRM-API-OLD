const defineGroupMemberHistory = (sequelize, DataTypes) => {
  const GroupMemberHistory = sequelize.define(
    "GroupMemberHistory",
    {
      groupMemberHistoryId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      groupMemberHistoryMasterId: {
        type: DataTypes.INTEGER,
        references: {
          model: "GroupMemberHistoryMasters",
          key: "groupMemberHistoryMasterId",
        },
      },
      groupMasterId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMasters", key: "groupMasterId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      userStatus: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isSelf: {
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

  GroupMemberHistory.associate = (models) => {
    GroupMemberHistory.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    GroupMemberHistory.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    GroupMemberHistory.belongsTo(models.User, {
      foreignKey: "userId",
      as: "memberDetail",
    });
  };
  return GroupMemberHistory;
};

module.exports = defineGroupMemberHistory;
