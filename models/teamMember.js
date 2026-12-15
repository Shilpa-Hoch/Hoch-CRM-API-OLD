const defineTeamMember = (sequelize, DataTypes) => {
  const TeamMember = sequelize.define(
    "TeamMember",
    {
      teamMemberId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      teamId: {
        type: DataTypes.INTEGER,
        references: { model: "Teams", key: "teamId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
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

  TeamMember.associate = (models) => {
    TeamMember.belongsTo(models.Team, {
      foreignKey: "teamId",
      as: "teamDetail",
    });
    TeamMember.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    TeamMember.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    TeamMember.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };

  return TeamMember;
};

module.exports = defineTeamMember;
