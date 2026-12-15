const defineAdditionalAllowanceDetail = (sequelize, DataTypes) => {
  const AdditionalAllowanceDetail = sequelize.define(
    "AdditionalAllowanceDetail",
    {
      additionalAllowanceDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      additionalDocument: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      otherAllowanceMasterId: {
        type: DataTypes.INTEGER,
        references: {
          model: "OtherAllowanceMasters",
          key: "otherAllowanceMasterId",
        },
      },
      additionalAllowanceId: {
        type: DataTypes.INTEGER,
        references: {
          model: "AdditionalAllowances",
          key: "additionalAllowanceId",
        },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      amount: {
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

  AdditionalAllowanceDetail.associate = (models) => {
    AdditionalAllowanceDetail.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    AdditionalAllowanceDetail.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return AdditionalAllowanceDetail;
};

module.exports = defineAdditionalAllowanceDetail;
