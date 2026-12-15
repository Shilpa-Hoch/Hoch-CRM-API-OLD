const defineLoanEMIDetail = (sequelize, DataTypes) => {
  const LoanEMIDetail = sequelize.define(
    "LoanEMIDetail",
    {
      loanEmiId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      loanId: {
        type: DataTypes.INTEGER,
        references: { model: "Loans", key: "loanId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      emiDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      emiAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      payPrincipal: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      payInterest: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      monthYear: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "month",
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

  LoanEMIDetail.associate = (models) => {
    LoanEMIDetail.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    LoanEMIDetail.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return LoanEMIDetail;
};

module.exports = defineLoanEMIDetail;
