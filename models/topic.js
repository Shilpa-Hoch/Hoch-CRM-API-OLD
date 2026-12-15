const defineTopic = (sequelize, DataTypes) => {
  const Topic = sequelize.define(
    "Topic",
    {
      topicId: {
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

  Topic.associate = (models) => {
    // Topic.belongsTo(models.State, {
    //   foreignKey: "stateId",
    //   as: "stateName",
    // });
    // Topic.belongsTo(models.Country, {
    //   foreignKey: "countryId",
    //   as: "countryName",
    // });
  };
  return Topic;
};

module.exports = defineTopic;
