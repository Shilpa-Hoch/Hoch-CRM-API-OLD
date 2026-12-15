const defineScreenCapture = (sequelize, DataTypes) => {
  const ScreenCapture = sequelize.define(
    "ScreenCapture",
    {
      screenShotId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      fileName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the userId column
      },
      fileUrl: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      sessionId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      ipv4Address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      from: {
        //browser, service
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the createdBy column
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the updatedBy column
      },
    },
    {
      timestamps: true,
    }
  );

  ScreenCapture.associate = (models) => {
    ScreenCapture.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };

  return ScreenCapture;
};

module.exports = defineScreenCapture;
