const defineModulePrice = (sequelize, DataTypes) => {
  const ModulePrice = sequelize.define(
    "ModulePrice",
    {
      modulePriceId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      roleId: {
        type: DataTypes.INTEGER,
        references: { model: "FormMasters", key: "roleId" },
      },
      countryId: {
        type: DataTypes.INTEGER,
        references: { model: "Countries", key: "countryId" },
      },
      monthPrice: {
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
        index: true, // Add an index to the createdBy column
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the updatedBy column
      },
    },
    {
      timestamps: true,
    }
  );

  ModulePrice.associate = (models) => {
    // ModulePrice.hasMany(models.FreeModule, {
    //   foreignKey: "modulePriceId",
    //   as: "freeModuleDetails",
    // });
    ModulePrice.belongsTo(models.FormMaster, {
      foreignKey: "roleId",
      as: "moduleDetail",
    });
    ModulePrice.belongsTo(models.Country, {
      foreignKey: "countryId",
      as: "countryDetail",
    });
    ModulePrice.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    ModulePrice.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return ModulePrice;
};

module.exports = defineModulePrice;
