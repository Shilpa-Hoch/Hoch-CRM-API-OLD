const defineChatbotMapping = (sequelize, DataTypes) => {
  const ChatbotMapping = sequelize.define(
    "ChatbotMapping",
    {
      chatbotMappingId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      chatbotId: {
        type: DataTypes.INTEGER,
        references: { model: "Chatbots", key: "chatbotId" },
      },
      topicId: {
        type: DataTypes.INTEGER,
        references: { model: "Topics", key: "topicId" },
      },
      responseId: {
        type: DataTypes.INTEGER,
        references: { model: "Responses", key: "responseId" },
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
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

  ChatbotMapping.associate = (models) => {
    ChatbotMapping.belongsTo(models.Topic, {
      foreignKey: "topicId",
      as: "topicDetail",
    });
    ChatbotMapping.belongsTo(models.Response, {
      foreignKey: "responseId",
      as: "responseDetail",
    });
    ChatbotMapping.belongsTo(models.Chatbot, {
      foreignKey: "chatbotId",
      as: "chatbotDetail",
    });
  };
  return ChatbotMapping;
};

module.exports = defineChatbotMapping;
