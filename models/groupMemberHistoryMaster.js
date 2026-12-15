const defineGroupMemberHistoryMaster = (sequelize, DataTypes) => {
  const GroupMemberHistoryMaster = sequelize.define(
    "GroupMemberHistoryMaster",
    {
      groupMemberHistoryMasterId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      groupMasterId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMasters", key: "groupMasterId" },
      },
      userMasterStatus: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      groupName: {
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

  GroupMemberHistoryMaster.associate = (models) => {
    GroupMemberHistoryMaster.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "senderDetail",
    });
    GroupMemberHistoryMaster.hasMany(models.GroupMemberHistory, {
      foreignKey: "groupMemberHistoryMasterId",
      as: "groupMemberStatusHistories",
    });
  };
  return GroupMemberHistoryMaster;
};

module.exports = defineGroupMemberHistoryMaster;
