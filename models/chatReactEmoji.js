const defineChatReactEmoji = (sequelize, DataTypes) => {
  const ChatReactEmoji = sequelize.define(
    "ChatReactEmoji",
    {
      chatReactEmojiId: {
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
      uniqueId: {
        type: DataTypes.STRING,
        references: { model: "ChatMessages", key: "uniqueId" },
      },
      emoji: {
        type: DataTypes.TEXT("long"),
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

  ChatReactEmoji.associate = (models) => {
    ChatReactEmoji.belongsTo(models.User, {
      foreignKey: "senderId",
      as: "senderDetail",
    });
  };
  return ChatReactEmoji;
};

module.exports = defineChatReactEmoji;
