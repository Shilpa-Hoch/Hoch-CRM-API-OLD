const defineSupplier = (sequelize, DataTypes) => {
  const Supplier = sequelize.define(
    "Supplier",
    {
      supplierId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      supplierCompanyName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      gstNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      supplierName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      type: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      contactNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: true,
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

  Supplier.associate = (models) => {
    Supplier.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    Supplier.belongsTo(models.Unit, {
      foreignKey: "unitId",
      as: "unitDetail",
    });
    Supplier.belongsTo(models.Country, {
      foreignKey: "countryId",
      as: "countryDetail",
    });
    Supplier.belongsTo(models.State, {
      foreignKey: "stateId",
      as: "stateDetail",
    });
    Supplier.belongsTo(models.City, {
      foreignKey: "cityId",
      as: "cityDetail",
    });
  };
  return Supplier;
};

module.exports = defineSupplier;
