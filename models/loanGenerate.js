const defineLoanGenerate = (sequelize, DataTypes) => {
  const LoanGenerate = sequelize.define(
    "LoanGenerate",
    {
      loanGenerateId: {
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
      totalAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      interestAmount: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      payAmount: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      balanceAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      lastPayDate: {
        type: DataTypes.DATE,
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

  LoanGenerate.associate = (models) => {
    LoanGenerate.belongsTo(models.Loan, {
      foreignKey: "loanId",
      as: "loanDetail",
    });

    LoanGenerate.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    LoanGenerate.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return LoanGenerate;
};

module.exports = defineLoanGenerate;
