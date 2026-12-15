const definePerformanceEvolutionEntry = (sequelize, DataTypes) => {
  const PerformanceEvolutionEntry = sequelize.define(
    "PerformanceEvolutionEntry",
    {
      performanceEvolutionEntryId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      performanceMasterId: {
        type: DataTypes.INTEGER,
        references: { model: "PerformanceMasters", key: "performanceMasterId" },
      },
      performanceEvolutionId: {
        type: DataTypes.INTEGER,
        references: {
          model: "PerformanceEvolutions",
          key: "performanceEvolutionId",
        },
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
      targetMonthlyOutput: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      measurementTechnique: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      resourceAssesment: {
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

  PerformanceEvolutionEntry.associate = (models) => {
    PerformanceEvolutionEntry.belongsTo(models.PerformanceEvolution, {
      foreignKey: "performanceEvolutionId",
      as: "PerformanceEvolutionDetail",
    });
    PerformanceEvolutionEntry.belongsTo(models.PerformanceMaster, {
      foreignKey: "performanceMasterId",
      as: "performanceMasterDetail",
    });
  };

  return PerformanceEvolutionEntry;
};

module.exports = definePerformanceEvolutionEntry;
