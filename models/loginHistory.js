const defineLoginHistory = (sequelize, DataTypes) => {
  const LoginHistory = sequelize.define(
    "LoginHistory",
    {
      loginHistoryId: {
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
      loginDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      logoutDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      ipv4Address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fromScreenCapture: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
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

  LoginHistory.associate = (models) => {
    LoginHistory.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return LoginHistory;
};

module.exports = defineLoginHistory;
