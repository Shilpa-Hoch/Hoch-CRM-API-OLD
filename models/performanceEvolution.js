const definePerformanceEvolution = (sequelize, DataTypes) => {
  const PerformanceEvolution = sequelize.define(
    "PerformanceEvolution",
    {
      performanceEvolutionId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      teamId: {
        type: DataTypes.INTEGER,
        references: { model: "Teams", key: "teamId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the userId column
      },
      year: {
        type: DataTypes.STRING,
      },
      month: {
        type: DataTypes.STRING,
      },
      isSubmit: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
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

  PerformanceEvolution.associate = (models) => {
    PerformanceEvolution.belongsTo(models.Team, {
      foreignKey: "teamId",
      as: "teamDetail",
    });
    PerformanceEvolution.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    PerformanceEvolution.hasMany(models.PerformanceEvolutionEntry, {
      foreignKey: "performanceEvolutionId",
      as: "performanceEvolutionEntries",
    });
  };

  return PerformanceEvolution;
};

module.exports = definePerformanceEvolution;
