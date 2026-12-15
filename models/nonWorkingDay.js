const defineNonWorkingDay = (sequelize, DataTypes) => {
  const NonWorkingDay = sequelize.define(
    "NonWorkingDay",
    {
      nonWorkingDayId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      date: {
        type: DataTypes.DATE,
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

  NonWorkingDay.associate = (models) => {
    NonWorkingDay.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    NonWorkingDay.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return NonWorkingDay;
};

module.exports = defineNonWorkingDay;
