const defineChatbot = (sequelize, DataTypes) => {
  const Chatbot = sequelize.define(
    "Chatbot",
    {
      chatbotId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      topicId: {
        type: DataTypes.INTEGER,
        references: { model: "Topics", key: "topicId" },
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

  Chatbot.associate = (models) => {
    Chatbot.hasMany(models.ChatbotMapping, {
      foreignKey: "chatbotId",
      as: "chatbotMappingDetail",
    });
    Chatbot.belongsTo(models.Topic, {
      foreignKey: "topicId",
      as: "topicDetail",
    });
  };
  return Chatbot;
};

module.exports = defineChatbot;
