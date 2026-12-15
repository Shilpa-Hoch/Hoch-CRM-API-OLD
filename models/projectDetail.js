const defineProjectDetail = (sequelize, DataTypes) => {
  const ProjectDetail = sequelize.define(
    "ProjectDetail",
    {
      projectDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      projectId: {
        type: DataTypes.STRING,
        references: { model: "Projects", key: "projectId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      categoryId: {
        type: DataTypes.INTEGER,
        references: { model: "CategoryMasters", key: "categoryId" },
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

  ProjectDetail.associate = (models) => {
    ProjectDetail.belongsTo(models.CategoryMaster, {
      foreignKey: "categoryId",
      as: "categoryDetail",
    });
  };
  return ProjectDetail;
};

module.exports = defineProjectDetail;
