const defineFavouriteChat = (sequelize, DataTypes) => {
  const FavouriteChat = sequelize.define(
    "FavouriteChat",
    {
      favouriteChatId: {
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
      memberId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      groupMasterId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMasters", key: "groupMasterId" },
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

  FavouriteChat.associate = (models) => {
    FavouriteChat.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    FavouriteChat.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    FavouriteChat.belongsTo(models.User, {
      foreignKey: "memberId",
      as: "memberDetail",
    });
    FavouriteChat.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    FavouriteChat.belongsTo(models.GroupMaster, {
      foreignKey: "groupMasterId",
      as: "groupMasterDetail",
    });
  };
  return FavouriteChat;
};

module.exports = defineFavouriteChat;
