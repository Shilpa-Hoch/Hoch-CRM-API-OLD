const defineCvResult = (sequelize, DataTypes) => {
  const CvResult = sequelize.define(
    "CvResult",
    {
      cvResultId: {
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
        allowNull: true,
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      score: {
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

  CvResult.associate = (models) => {
    CvResult.belongsTo(models.CvScannerProcess, {
      foreignKey: "cvScannerProcessId",
      as: "cvScannerProcessDetail",
    });
    CvResult.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CvResult.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };

  return CvResult;
};

module.exports = defineCvResult;
