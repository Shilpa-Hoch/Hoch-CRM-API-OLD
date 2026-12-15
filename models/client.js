const defineClient = (sequelize, DataTypes) => {
  const Client = sequelize.define(
    "Client",
    {
      clientId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      // unitId: {
      //   type: DataTypes.INTEGER,
      //   references: { model: "Units", key: "unitId" },
      // },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      clientCompanyName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      panNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      gstNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      contactPerson: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      contactNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      alternateContactNo: {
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

  Client.associate = (models) => {
    Client.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    // Client.belongsTo(models.Unit, {
    //   foreignKey: "unitId",
    //   as: "unitDetail",
    // });
    Client.belongsTo(models.Country, {
      foreignKey: "countryId",
      as: "countryDetail",
    });
    Client.belongsTo(models.State, {
      foreignKey: "stateId",
      as: "stateDetail",
    });
    Client.belongsTo(models.City, {
      foreignKey: "cityId",
      as: "cityDetail",
    });
  };
  return Client;
};

module.exports = defineClient;
