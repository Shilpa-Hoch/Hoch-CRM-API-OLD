const defineNotificationMaster = (sequelize, DataTypes) => {
  const NotificationMaster = sequelize.define(
    "NotificationMaster",
    {
      senderId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      receiverId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      link: {
        type: DataTypes.STRING,
      },
      description: {
        type: DataTypes.TEXT("long"),
      },
      heading: {
        type: DataTypes.STRING,
      },
      priorityId: {
        type: DataTypes.INTEGER,
        references: { model: "PriorityMasters", key: "priorityId" },
      },
      type: {
        type: DataTypes.STRING,
      },
      seenDate: {
        type: DataTypes.DATE,
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      isSeen: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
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
  NotificationMaster.associate = (models) => {
    NotificationMaster.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    NotificationMaster.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    NotificationMaster.belongsTo(models.User, {
      foreignKey: "senderId",
      as: "senderData",
    });
    NotificationMaster.belongsTo(models.User, {
      foreignKey: "receiverId",
      as: "receiverData",
    });
    NotificationMaster.belongsTo(models.PriorityMaster, {
      foreignKey: "priorityId",
      as: "priorityData",
    });
  };
  return NotificationMaster;
};

module.exports = defineNotificationMaster;
