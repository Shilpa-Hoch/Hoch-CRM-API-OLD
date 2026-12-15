const defineSalaryCreditMaster = (sequelize, DataTypes) => {
  const SalaryCreditMaster = sequelize.define(
    "SalaryCreditMaster",
    {
      salaryCreditMasterId: {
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
      percentage: {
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

  SalaryCreditMaster.associate = (models) => {};
  return SalaryCreditMaster;
};

module.exports = defineSalaryCreditMaster;
