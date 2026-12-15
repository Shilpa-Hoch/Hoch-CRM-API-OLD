const defineResponse = (sequelize, DataTypes) => {
  const Response = sequelize.define(
    "Response",
    {
      responseId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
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

  Response.associate = (models) => {
    // Response.belongsTo(models.State, {
    //   foreignKey: "stateId",
    //   as: "stateName",
    // });
    // Response.belongsTo(models.Country, {
    //   foreignKey: "countryId",
    //   as: "countryName",
    // });
  };
  return Response;
};

module.exports = defineResponse;
