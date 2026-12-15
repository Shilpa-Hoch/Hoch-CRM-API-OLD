const defineEmailHistory = (sequelize, DataTypes) => {
  const EmailHistory = sequelize.define(
    "EmailHistory",
    {
      emailHistoryId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      toEmailId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fromEmailId: {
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
      subject: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      body: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
      },
      sendStatus: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      timestamps: true,
    }
  );

  EmailHistory.associate = (models) => {
    EmailHistory.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return EmailHistory;
};

module.exports = defineEmailHistory;
