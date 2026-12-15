const defineProject = (sequelize, DataTypes) => {
  const Project = sequelize.define(
    "Project",
    {
      projectId: {
        type: DataTypes.STRING,
        primaryKey: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      prefix: {
        type: DataTypes.STRING,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      startDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      endDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      priorityId: {
        type: DataTypes.INTEGER,
        references: { model: "PriorityMasters", key: "priorityId" },
      },
      description: {
        type: DataTypes.TEXT("long"),
      },
      projectStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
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
      hooks: {
        async beforeCreate(instance) {
          const sequenceName = "project_sequence";
          const sequenceQuery = `UPDATE sequences SET value = LAST_INSERT_ID(value + 1) WHERE name = '${sequenceName}';`;
          const [result] = await sequelize.query(sequenceQuery);

          const sequenceNumber = result?.insertId?.toString().padStart(6, "0");
          instance.projectId = `${sequenceNumber}`;
        },
      },
    },
    {
      timestamps: true,
    }
  );

  Project.associate = (models) => {
    Project.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Project.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    Project.belongsTo(models.User, {
      foreignKey: "userId",
      as: "projectManagerDetail",
    });
    Project.belongsTo(models.PriorityMaster, {
      foreignKey: "priorityId",
      as: "priorityDetail",
    });
    Project.hasMany(models.ProjectDocuments, {
      foreignKey: "projectId",
      as: "projectDocuments",
    });
    Project.hasMany(models.ProjectDetail, {
      foreignKey: "projectId",
      as: "projectDetails",
    });
    Project.hasMany(models.TaskDetail, {
      foreignKey: "projectId",
      as: "taskDetails",
    });
    Project.hasMany(models.Task, {
      foreignKey: "projectId",
      as: "tasks",
    });
  };
  return Project;
};

module.exports = defineProject;
