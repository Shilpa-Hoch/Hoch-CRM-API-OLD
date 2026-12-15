const defineDocumentUsers = (sequelize, DataTypes) => {
  const DocumentUsers = sequelize.define(
    "DocumentUsers",
    {
      documentUserId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      documentId: {
        type: DataTypes.INTEGER,
        references: { model: "Documents", key: "documentId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      view: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      edit: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      owner: {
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

  DocumentUsers.associate = (models) => {
    DocumentUsers.belongsTo(models.Document, {
      foreignKey: "documentId",
      as: "documentDetail",
    });
    DocumentUsers.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return DocumentUsers;
};

module.exports = defineDocumentUsers;
