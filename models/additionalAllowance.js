const defineAdditionalAllowance = (sequelize, DataTypes) => {
  const AdditionalAllowance = sequelize.define(
    "AdditionalAllowance",
    {
      additionalAllowanceId: {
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
      paymentDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      paymentStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
      },
      allowanceStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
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

  AdditionalAllowance.associate = (models) => {
    AdditionalAllowance.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    AdditionalAllowance.hasMany(models.AdditionalAllowanceDetail, {
      foreignKey: "additionalAllowanceId",
      as: "additionalAllowanceDetails",
    });
    AdditionalAllowance.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    AdditionalAllowance.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    AdditionalAllowance.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return AdditionalAllowance;
};

module.exports = defineAdditionalAllowance;
