const defineTaskDetail = (sequelize, DataTypes) => {
  const TaskDetail = sequelize.define(
    "TaskDetail",
    {
      taskDetailId: {
        type: DataTypes.STRING,
        primaryKey: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      prefix: {
        type: DataTypes.STRING,
      },
      projectId: {
        type: DataTypes.STRING,
        references: { model: "Projects", key: "projectId" },
      },
      taskId: {
        type: DataTypes.INTEGER,
        references: { model: "Tasks", key: "taskId" },
      },
      assignedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      finalStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
      },
      holdReason: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      taskStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
      },
      startDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      endDate: {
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
      hooks: {
        async beforeCreate(instance) {
          const sequenceName = "task_detail_sequence";
          const sequenceQuery = `UPDATE sequences SET value = LAST_INSERT_ID(value + 1) WHERE name = '${sequenceName}';`;
          const [result] = await sequelize.query(sequenceQuery);

          const sequenceNumber = result?.insertId?.toString().padStart(6, "0");
          instance.taskDetailId = `${sequenceNumber}`;
        },
      },
    },
    {
      timestamps: true,
    }
  );

  TaskDetail.associate = (models) => {
    TaskDetail.hasMany(models.TaskDetailDocuments, {
      foreignKey: "taskDetailId",
      as: "taskDetailDocuments",
    });

    TaskDetail.belongsTo(models.Project, {
      foreignKey: "projectId",
      as: "projectDetail",
    });

    TaskDetail.belongsTo(models.Task, {
      foreignKey: "taskId",
      as: "mainTask",
    });

    TaskDetail.belongsTo(models.User, {
      foreignKey: "assignedBy",
      as: "assignedByUser",
    });

    TaskDetail.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userName",
    });

    TaskDetail.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });

    TaskDetail.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return TaskDetail;
};

module.exports = defineTaskDetail;
