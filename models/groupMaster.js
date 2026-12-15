const defineGroupMaster = (sequelize, DataTypes) => {
  const GroupMaster = sequelize.define(
    "GroupMaster",
    {
      groupMasterId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      name: {
        type: DataTypes.STRING,
      },
      icon: {
        type: DataTypes.STRING,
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

  GroupMaster.associate = (models) => {
    GroupMaster.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    GroupMaster.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    GroupMaster.hasMany(models.GroupMember, {
      foreignKey: "groupMasterId",
      as: "groupMembers",
    });
  };
  return GroupMaster;
};

module.exports = defineGroupMaster;
