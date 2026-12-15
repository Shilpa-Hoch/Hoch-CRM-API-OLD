const defineOrder = (sequelize, DataTypes) => {
  const Order = sequelize.define(
    "Order",
    {
      orderId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyBillId: {
        type: DataTypes.INTEGER,
        references: {
          model: "CompanyBills",
          key: "companyBillId",
        },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      transactionId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      payAmount: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      payDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      paymentStatus: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      requestData: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      responseData: {
        type: DataTypes.JSON,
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

  Order.associate = (models) => {
    Order.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    Order.belongsTo(models.CompanyBill, {
      foreignKey: "companyBillId",
      as: "companyBillDetails",
    });
    Order.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetails",
    });
    Order.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Order.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Order;
};

module.exports = defineOrder;
