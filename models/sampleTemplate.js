const defineSampleTemplate = (sequelize, DataTypes) => {
  const SampleTemplate = sequelize.define(
    "SampleTemplate",
    {
      emailNotificationId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      body: {
        type: DataTypes.TEXT("long"),
        allowNull: false,
      },
      isCrmManageNotification: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isEmailMasterTemplate: {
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

  SampleTemplate.associate = (models) => {
    SampleTemplate.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    SampleTemplate.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return SampleTemplate;
};

module.exports = defineSampleTemplate;
