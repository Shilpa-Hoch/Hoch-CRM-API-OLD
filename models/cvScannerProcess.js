const defineCvScannerProcess = (sequelize, DataTypes) => {
  const CvScannerProcess = sequelize.define(
    "CvScannerProcess",
    {
      cvScannerProcessId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      processName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      jobTitle: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      skills: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      education: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      minExpYears: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      maxExpYears: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      minSkillPercentage: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      responseStatus: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      country: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      state: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      city: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      pincode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      scannerProcessStatus: {
        type: DataTypes.STRING,
        default: "pending",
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

  CvScannerProcess.associate = (models) => {
    CvScannerProcess.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CvScannerProcess.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };

  return CvScannerProcess;
};

module.exports = defineCvScannerProcess;
