const defineOtherAllowanceMaster = (sequelize, DataTypes) => {
  const OtherAllowanceMaster = sequelize.define(
    "OtherAllowanceMaster",
    {
      otherAllowanceMasterId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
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

  OtherAllowanceMaster.associate = (models) => {
    OtherAllowanceMaster.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    OtherAllowanceMaster.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    OtherAllowanceMaster.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return OtherAllowanceMaster;
};

module.exports = defineOtherAllowanceMaster;
