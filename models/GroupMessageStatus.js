const defineGroupMessageStatus = (sequelize, DataTypes) => {
  const GroupMessageStatus = sequelize.define(
    "GroupMessageStatus",
    {
      groupMessageStatusId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      chatId: {
        type: DataTypes.INTEGER,
        references: { model: "ChatMessages", key: "chatId" },
      },
      groupMemberId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMembers", key: "groupMemberId" },
      },
      isVisible: {
        type: DataTypes.BOOLEAN,
        defaultValue: true, // Visible chat to the member by default
      },
      isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      messageReadDate: {
        type: DataTypes.DATE,
      },
    },
    {
      timestamps: true,
    }
  );

  GroupMessageStatus.associate = (models) => {
    GroupMessageStatus.belongsTo(models.ChatMessage, {
      foreignKey: "chatId",
      as: "chatMessage",
    });
    GroupMessageStatus.belongsTo(models.GroupMember, {
      foreignKey: "groupMemberId",
      as: "groupMember",
    });
  };

  return GroupMessageStatus;
};

module.exports = defineGroupMessageStatus;
