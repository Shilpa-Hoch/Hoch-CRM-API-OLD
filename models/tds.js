const defineTDS = (sequelize, DataTypes) => {
  const Tds = sequelize.define(
    "Tds",
    {
      tdsId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      tdsSection: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      percentageId: {
        type: DataTypes.INTEGER,
        references: { model: "Percentages", key: "percentageId" },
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

  Tds.associate = (models) => {
    Tds.belongsTo(models.Percentage, {
      foreignKey: "percentageId",
      as: "percentageDetail",
    });
  };
  return Tds;
};

module.exports = defineTDS;
