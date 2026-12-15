const definePerformanceMaster = (sequelize, DataTypes) => {
  const PerformanceMaster = sequelize.define(
    "PerformanceMaster",
    {
      performanceMasterId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      kra: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      kpi: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      role: {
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

  PerformanceMaster.associate = (models) => {};
  return PerformanceMaster;
};

module.exports = definePerformanceMaster;
