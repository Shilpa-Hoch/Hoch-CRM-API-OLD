const defineCronSetting = (sequelize, DataTypes) => {
  const CronSetting = sequelize.define(
    "CronSetting",
    {
      cronSettingId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      cronTime: {
        type: DataTypes.STRING,
        allowNull: false,
        // defaultValue: "0 9 * * *", // Default to 9 AM daily
      },
      monthly: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      daily: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isCompanyCron: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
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
  CronSetting.associate = (models) => {
    CronSetting.hasMany(models.ModulePrice, {
      foreignKey: "countryId",
      as: "modulePriceDetails",
    });
  };
  return CronSetting;
};

module.exports = defineCronSetting;
