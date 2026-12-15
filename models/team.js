const defineTeam = (sequelize, DataTypes) => {
  const Team = sequelize.define(
    "Team",
    {
      teamId: {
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
        allowNull: false,
      },
      teamLeadId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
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

  Team.associate = (models) => {
    Team.belongsTo(models.User, {
      foreignKey: "teamLeadId",
      as: "teamLeadDetail",
    });
    Team.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Team.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    Team.hasMany(models.TeamMember, {
      foreignKey: "teamId",
      as: "teamMembers",
    });
  };

  return Team;
};

module.exports = defineTeam;
