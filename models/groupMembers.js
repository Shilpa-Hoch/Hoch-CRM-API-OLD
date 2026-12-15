const defineGroupMember = (sequelize, DataTypes) => {
  const GroupMember = sequelize.define(
    "GroupMember",
    {
      groupMemberId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      groupMasterId: {
        type: DataTypes.INTEGER,
        references: { model: "GroupMasters", key: "groupMasterId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      deleteTime: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      leftChat: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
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

  GroupMember.associate = (models) => {
    GroupMember.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    GroupMember.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    GroupMember.belongsTo(models.User, {
      foreignKey: "userId",
      as: "memberDetail",
    });
  };
  return GroupMember;
};

module.exports = defineGroupMember;
