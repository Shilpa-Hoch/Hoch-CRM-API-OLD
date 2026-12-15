const defineTimezone = (sequelize, DataTypes) => {
  const Timezone = sequelize.define("Timezone", {
    timezoneId: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    timezone: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });

  Timezone.associate = (models) => {};
  return Timezone;
};

module.exports = defineTimezone;
