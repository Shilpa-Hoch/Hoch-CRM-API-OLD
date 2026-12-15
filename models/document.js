const defineDocument = (sequelize, DataTypes) => {
  const Document = sequelize.define(
    "Document",
    {
      documentId: {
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
      projectId: {
        type: DataTypes.STRING,
        references: { model: "Projects", key: "projectId" },
      },
      documentName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      documentFile: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      documentFileName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      documentFileType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      shareType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the createdBy column
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the updatedBy column
      },
    },
    {
      timestamps: true,
    }
  );

  Document.associate = (models) => {
    Document.hasMany(models.DocumentComments, {
      foreignKey: "documentId",
      as: "replies",
    });
    Document.hasMany(models.DocumentUsers, {
      foreignKey: "documentId",
      as: "sharedWith",
    });
    Document.belongsTo(models.Project, {
      foreignKey: "projectId",
      as: "projectDetail",
    });
    Document.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    Document.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Document.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Document;
};

module.exports = defineDocument;
