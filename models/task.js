const defineTask = (sequelize, DataTypes) => {
  const Task = sequelize.define(
    "Task",
    {
      taskId: {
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
      projectId: {
        type: DataTypes.STRING,
        references: { model: "Projects", key: "projectId" },
      },
      categoryId: {
        type: DataTypes.INTEGER,
        references: { model: "CategoryMasters", key: "categoryId" },
      },
      priorityId: {
        type: DataTypes.INTEGER,
        references: { model: "PriorityMasters", key: "priorityId" },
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
        allowNull: false,
      },
      endDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      reopenDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isReopen: {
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

  Task.associate = (models) => {
    Task.belongsTo(models.Project, {
      foreignKey: "projectId",
      as: "projectDetail",
    });
    Task.belongsTo(models.CategoryMaster, {
      foreignKey: "categoryId",
      as: "categoryDetail",
    });
    Task.hasMany(models.TaskDocuments, {
      foreignKey: "taskId",
      as: "taskDocuments",
    });
    Task.belongsTo(models.PriorityMaster, {
      foreignKey: "priorityId",
      as: "priorityDetail",
    });

    Task.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Task.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    Task.hasMany(models.TaskDetail, {
      foreignKey: "taskId",
      as: "taskDetails",
    });
  };
  return Task;
};
module.exports = defineTask;
