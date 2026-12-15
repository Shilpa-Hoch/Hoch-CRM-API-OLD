const defineCronHistory = (sequelize, DataTypes) => {
  const CronHistory = sequelize.define(
    "CronHistory",
    {
      cronHistoryId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        allowNull: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      cronName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      startTime: {
        type: DataTypes.DATE,
      },
      endTime: {
        type: DataTypes.DATE,
      },
      cronStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
      },
      isCompanyCron: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      errorMessage: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      errorDetail: {
        type: DataTypes.JSON,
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
  CronHistory.associate = (models) => {
    CronHistory.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
  };
  return CronHistory;
};

module.exports = defineCronHistory;
