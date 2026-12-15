const defineFormHistory = (sequelize, DataTypes) => {
  const FormHistory = sequelize.define(
    "FormHistory",
    {
      formHistoryId: {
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
      formName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      formUrl: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      timestamps: true,
    }
  );

  FormHistory.associate = (models) => {
    FormHistory.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return FormHistory;
};

module.exports = defineFormHistory;
