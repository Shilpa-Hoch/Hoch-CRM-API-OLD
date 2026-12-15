const defineCvScanner = (sequelize, DataTypes) => {
  const CvScanner = sequelize.define(
    "CvScanner",
    {
      cvScannerId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      cvScannerProcessId: {
        type: DataTypes.INTEGER,
        references: { model: "CvScannerProcesses", key: "cvScannerProcessId" },
      },
      cv: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      scannerStatus: {
        type: DataTypes.STRING,
        default: "pending",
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

  CvScanner.associate = (models) => {
    CvScanner.belongsTo(models.CvScannerProcess, {
      foreignKey: "cvScannerProcessId",
      as: "cvScannerProcessDetail",
    });
    CvScanner.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CvScanner.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };

  return CvScanner;
};

module.exports = defineCvScanner;
