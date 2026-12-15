const defineLoan = (sequelize, DataTypes) => {
  const Loan = sequelize.define(
    "Loan",
    {
      loanId: {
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
      loanAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      approvedAmount: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      accountYear: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      applyDate: {
        // user requested loan date
        type: DataTypes.DATE,
        allowNull: false,
      },
      approvedDate: {
        //admin approved date
        type: DataTypes.DATE,
        allowNull: true,
      },
      loanDate: {
        //admin approved date
        type: DataTypes.DATE,
        allowNull: true,
      },
      emi: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      rateOfInterest: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      loanStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending",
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

  Loan.associate = (models) => {
    Loan.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userName",
    });

    Loan.hasOne(models.LoanGenerate, {
      foreignKey: "loanId",
      as: "loanGenerateDetail",
    });

    Loan.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    Loan.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Loan;
};

module.exports = defineLoan;
