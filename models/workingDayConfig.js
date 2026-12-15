const defineWorkingDay = (sequelize, DataTypes) => {
  const WorkingDayConfig = sequelize.define(
    "WorkingDayConfig",
    {
      workingDayConfigId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      week1: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      week2: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      week3: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      week4: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      week5: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      monday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      tuesday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      wednesday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      thursday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      friday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      saturday: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      sunday: {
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

  WorkingDayConfig.associate = (models) => {
    WorkingDayConfig.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    WorkingDayConfig.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return WorkingDayConfig;
};

module.exports = defineWorkingDay;
