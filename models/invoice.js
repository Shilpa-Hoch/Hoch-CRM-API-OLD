const defineInvoice = (sequelize, DataTypes) => {
  const Invoice = sequelize.define(
    "Invoice",
    {
      invoiceId: {
        type: DataTypes.STRING,
        primaryKey: true,
        // autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },

      supplierId: {
        type: DataTypes.INTEGER,
        references: { model: "Suppliers", key: "supplierId" },
      },
      clientId: {
        type: DataTypes.INTEGER,
        references: { model: "Clients", key: "clientId" },
      },
      unitId: {
        type: DataTypes.INTEGER,
        references: { model: "Units", key: "unitId" },
      },
      tdsId: {
        type: DataTypes.INTEGER,
        references: { model: "Tds", key: "tdsId" },
      },
      amount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      GSTType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      GSTPercentage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      GSTAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tdsSection: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      tdsPercentage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      TDSAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      payAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      invoiceFile: {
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

  Invoice.associate = (models) => {
    Invoice.hasMany(models.InvoiceDetail, {
      foreignKey: "invoiceId",
      as: "invoiceDetails",
    });

    Invoice.belongsTo(models.Supplier, {
      foreignKey: "supplierId",
      as: "supplierDetail",
    });
    Invoice.belongsTo(models.Client, {
      foreignKey: "clientId",
      as: "clientDetail",
    });
    Invoice.belongsTo(models.Tds, {
      foreignKey: "tdsId",
      as: "tdsDetail",
    });
    Invoice.belongsTo(models.Unit, {
      foreignKey: "unitId",
      as: "unitDetail",
    });
    Invoice.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Invoice.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Invoice;
};
module.exports = defineInvoice;
