const defineUploadScreenCaptureManual = (sequelize, DataTypes) => {
  const UploadScreenCaptureManual = sequelize.define(
    "UploadScreenCaptureManual",
    {
      manualId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      pdfManual: {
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
  UploadScreenCaptureManual.associate = (models) => {};
  return UploadScreenCaptureManual;
};

module.exports = defineUploadScreenCaptureManual;
