const defineTaskDetailDocuments = (sequelize, DataTypes) => {
  const TaskDetailDocuments = sequelize.define(
    "TaskDetailDocuments",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      taskDetailId: {
        type: DataTypes.STRING,
        references: { model: "TaskDetails", key: "taskDetailId" },
      },
      fileType: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      filePath: {
        type: DataTypes.STRING,
        allowNull: false,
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

  return TaskDetailDocuments;
};

module.exports = defineTaskDetailDocuments;
