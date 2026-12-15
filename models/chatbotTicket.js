const defineChatbotTicket = (sequelize, DataTypes) => {
  const ChatbotTicket = sequelize.define(
    "ChatbotTicket",
    {
      iTicketId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      iTicketUniqueId: {
        type: DataTypes.STRING,
        unique: true,
      },
      iUserId: {
        //Ticked From
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      iCompanyId: {
        //Ticked From
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      vTicketStatus: {
        type: DataTypes.STRING,
        defaultValue: "Pending",
      },
      iAssignId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      resolvedDate: {
        type: DataTypes.DATE,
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

  ChatbotTicket.associate = (models) => {
    ChatbotTicket.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    ChatbotTicket.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    ChatbotTicket.belongsTo(models.User, {
      foreignKey: "iAssignId",
      as: "assignUser",
    });
    ChatbotTicket.belongsTo(models.User, {
      foreignKey: "iUserId",
      as: "ticketBy",
    });
    ChatbotTicket.belongsTo(models.Company, {
      foreignKey: "iCompanyId",
      as: "companyBy",
    });
  };
  return ChatbotTicket;
};

module.exports = defineChatbotTicket;
