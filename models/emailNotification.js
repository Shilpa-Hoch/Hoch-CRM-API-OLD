const defineEmailNotification = (sequelize, DataTypes) => {
  const EmailNotification = sequelize.define(
    "EmailNotification",
    {
      emailNotificationId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      fromName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fromEmail: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      ipAddress: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      cc: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      bcc: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      body: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
      },
      isCrmManageNotification: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isSend: {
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

  EmailNotification.associate = (models) => {
    EmailNotification.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    EmailNotification.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return EmailNotification;
};

module.exports = defineEmailNotification;
