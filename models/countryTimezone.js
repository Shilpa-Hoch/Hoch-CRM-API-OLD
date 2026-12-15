const defineCountryTimezone = (sequelize, DataTypes) => {
  const CountryTimezone = sequelize.define("CountryTimezone", {
    countryTimezoneId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    countryId: {
      type: DataTypes.INTEGER,
      references: { model: "Countries", key: "countryId" },
    },
    timezoneId: {
      type: DataTypes.INTEGER,
      references: { model: "Timezones", key: "timezoneId" },
    },
    timezone: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    status: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  });

  CountryTimezone.associate = (models) => {};
  return CountryTimezone;
};

module.exports = defineCountryTimezone;
