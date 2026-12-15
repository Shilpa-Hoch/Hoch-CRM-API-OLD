const defineEmailNotificationFooter = (sequelize, DataTypes) => {
  const EmailNotificationFooter = sequelize.define(
    "EmailNotificationFooter",
    {
      emailNotificationFooterId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      footerBody: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
      },
      isCrmManage: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isAdmin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isEmployee: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isHr: {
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

  EmailNotificationFooter.associate = (models) => {
    EmailNotificationFooter.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    EmailNotificationFooter.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return EmailNotificationFooter;
};

module.exports = defineEmailNotificationFooter;
