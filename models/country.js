const defineCountry = (sequelize, DataTypes) => {
  const Country = sequelize.define(
    "Country",
    {
      countryId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      shortName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      countryCode: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      currencySymbol: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      currencyName: {
        type: DataTypes.STRING,
        allowNull: false,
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

  Country.associate = (models) => {
    Country.hasMany(models.ModulePrice, {
      foreignKey: "countryId",
      as: "modulePriceDetails",
    });
    Country.hasMany(models.CountryTimezone, {
      foreignKey: "countryId",
      as: "countryTimezones",
    });
  };
  return Country;
};

module.exports = defineCountry;
