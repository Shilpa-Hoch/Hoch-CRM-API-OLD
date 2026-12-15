const definePayment = (sequelize, DataTypes) => {
  const Payment = sequelize.define(
    "Payment",
    {
      paymentId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      startDate: {
        type: DataTypes.DATE,
      },
      endDate: {
        type: DataTypes.DATE,
      },
      projectId: {
        type: DataTypes.STRING,
        references: { model: "Projects", key: "projectId" },
      },
      amount: {
        type: DataTypes.INTEGER,
      },
      paymentStatus: {
        type: DataTypes.STRING,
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

  return Payment;
};

module.exports = definePayment;
