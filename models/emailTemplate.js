const defineEmailTemplate = (sequelize, DataTypes) => {
  const EmailTemplate = sequelize.define(
    "EmailTemplate",
    {
      templateId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      fromName: {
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
      templateStatus: {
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

  EmailTemplate.associate = (models) => {
    EmailTemplate.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    EmailTemplate.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return EmailTemplate;
};

module.exports = defineEmailTemplate;
