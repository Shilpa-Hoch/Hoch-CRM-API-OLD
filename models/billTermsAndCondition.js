const defineBillTermsAndCondition = (sequelize, DataTypes) => {
  const BillTermsAndCondition = sequelize.define(
    "BillTermsAndCondition",
    {
      billTermsAndConditionId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.TEXT("long"),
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

  BillTermsAndCondition.associate = (models) => {};
  return BillTermsAndCondition;
};

module.exports = defineBillTermsAndCondition;
