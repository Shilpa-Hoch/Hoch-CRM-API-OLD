const defineScreenCaptureFileUpload = (sequelize, DataTypes) => {
  const ScreenCaptureFileUpload = sequelize.define(
    "ScreenCaptureFileUpload",
    {
      screenCaptureFileUploadId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      version: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      os: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      scFile: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      body: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      activeStatus: {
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

  ScreenCaptureFileUpload.associate = (models) => {};
  return ScreenCaptureFileUpload;
};

module.exports = defineScreenCaptureFileUpload;
