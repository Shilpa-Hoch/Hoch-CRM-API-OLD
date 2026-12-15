const defineChatBotMessage = (sequelize, DataTypes) => {
  const ChatBotMessage = sequelize.define(
    "ChatBotMessage",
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
      iTicketId: {
        type: DataTypes.INTEGER,
        references: { model: "ChatbotTickets", key: "iTicketId" },
      },
      topicId: {
        type: DataTypes.INTEGER,
        references: { model: "Topics", key: "topicId" },
      },
      senderId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      receiverId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      uniqueId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      contentType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fileContentType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fileName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      message: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      isSystemGenerateMessage: {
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

  ChatBotMessage.associate = (models) => {
    ChatBotMessage.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });

    ChatBotMessage.belongsTo(models.User, {
      foreignKey: "senderId",
      as: "senderDetail",
    });

    ChatBotMessage.belongsTo(models.User, {
      foreignKey: "receiverId",
      as: "recevierDetail",
    });

    ChatBotMessage.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    ChatBotMessage.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });

    ChatBotMessage.belongsTo(models.ChatbotTicket, {
      foreignKey: "iTicketId",
      as: "ticket_detail",
    });

    // ChatBotMessage.belongsTo(models.Topic, {
    //   foreignKey: "topicId",
    //   as: "topic_details",
    // });
  };

  return ChatBotMessage;
};

module.exports = defineChatBotMessage;
