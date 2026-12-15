const defineCity = (sequelize, DataTypes) => {
  const City = sequelize.define(
    "City",
    {
      cityId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      countryId: {
        type: DataTypes.INTEGER,
        references: { model: "Countries", key: "countryId" },
      },
      stateId: {
        type: DataTypes.INTEGER,
        references: { model: "States", key: "stateId" },
      },
      name: {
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

  City.associate = (models) => {
    City.belongsTo(models.State, {
      foreignKey: "stateId",
      as: "stateName",
    });
    City.belongsTo(models.Country, {
      foreignKey: "countryId",
      as: "countryName",
    });
  };
  return City;
};

module.exports = defineCity;
