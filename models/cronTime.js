const defineCronTime = (sequelize, DataTypes) => {
  const CronTime = sequelize.define(
    "CronTime",
    {
      cronTimeId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      cronTimeMinus: {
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
  CronTime.associate = (models) => {};
  return CronTime;
};

module.exports = defineCronTime;
