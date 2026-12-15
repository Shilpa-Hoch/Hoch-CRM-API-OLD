const defineChatMessage = (sequelize, DataTypes) => {
  const ChatMessage = sequelize.define(
    "ChatMessage",
    {
      chatId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      senderId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      receiverId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      groupMasterId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMasters", key: "groupMasterId" },
      },
      groupMemberId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMembers", key: "groupMemberId" },
      },
      groupMemberHistoryMasterId: {
        type: DataTypes.INTEGER,
        references: {
          model: "GroupMemberHistoryMasters",
          key: "groupMemberHistoryMasterId",
        },
      },
      uniqueId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      replyTo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      contentType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fileName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      type: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      message: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      isReactMessage: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isEdited: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isMessage: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isSend: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isDeliver: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      messageReadDate: {
        type: DataTypes.DATE,
      },
      isVisibleToSender: {
        type: DataTypes.BOOLEAN,
        defaultValue: true, // Messages are visible to the sender by default
      },
      isVisibleToReceiver: {
        type: DataTypes.BOOLEAN,
        defaultValue: true, // Messages are visible to the receiver by default
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      videoRecordingDuration: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      isOnlyEmojiFlag: {
        //Only Emoji Flag
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      iForwardMessageId: {
        //Forward Message ID
        type: DataTypes.INTEGER,
        references: { model: "ChatMessage", key: "chatId" },
      },
    },
    {
      timestamps: true,
    }
  );

  ChatMessage.associate = (models) => {
    ChatMessage.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    ChatMessage.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    ChatMessage.belongsTo(models.User, {
      foreignKey: "receiverId",
      as: "recevierDetail",
    });
    ChatMessage.belongsTo(models.User, {
      foreignKey: "senderId",
      as: "senderDetail",
    });
    ChatMessage.belongsTo(models.GroupMaster, {
      foreignKey: "groupMasterId",
      as: "groupMasterDetail",
    });
    ChatMessage.belongsTo(models.GroupMemberHistoryMaster, {
      foreignKey: "groupMemberHistoryMasterId",
      as: "groupMemberHistory",
    });
    ChatMessage.hasMany(models.GroupMessageStatus, {
      foreignKey: "chatId",
      as: "groupMessageStatus",
    });
    ChatMessage.hasMany(models.GroupMessageStatus, {
      foreignKey: "chatId",
      as: "groupMessageVisibleStatus",
    });
    ChatMessage.hasMany(models.ChatReactEmoji, {
      foreignKey: "uniqueId",
      sourceKey: "uniqueId",
      as: "reactions",
    });
    ChatMessage.belongsTo(models.ChatMessage, {
      foreignKey: "iForwardMessageId",
      as: "forwardedMessage",
    });
  };
  return ChatMessage;
};

module.exports = defineChatMessage;
