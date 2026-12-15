const defineMailer = (sequelize, DataTypes) => {
  const Mailer = sequelize.define(
    "Mailer",
    {
      mailerId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      ipAddress: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: false,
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
      isSendToAdmin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSendToUs: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSendToAll: {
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

  Mailer.associate = (models) => {
    Mailer.hasMany(models.MailerDetail, {
      foreignKey: "mailerId",
      as: "mailerDetails",
    });
    Mailer.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Mailer.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Mailer;
};

module.exports = defineMailer;
