const defineUnit = (sequelize, DataTypes) => {
  const Unit = sequelize.define(
    "Unit",
    {
      unitId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      unitName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      manager: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      contact: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      countryId: {
        type: DataTypes.INTEGER,
        references: { model: "Countries", key: "countryId" },
      },
      stateId: {
        type: DataTypes.INTEGER,
        references: { model: "States", key: "stateId" },
      },
      cityId: {
        type: DataTypes.INTEGER,
        references: { model: "Cities", key: "cityId" },
      },
      pincode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isActive: {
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

  Unit.associate = (models) => {
    Unit.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    Unit.belongsTo(models.Country, {
      foreignKey: "countryId",
      as: "countryDetail",
    });
    Unit.belongsTo(models.State, {
      foreignKey: "stateId",
      as: "stateDetail",
    });
    Unit.belongsTo(models.City, {
      foreignKey: "cityId",
      as: "cityDetail",
    });
  };
  return Unit;
};

module.exports = defineUnit;
