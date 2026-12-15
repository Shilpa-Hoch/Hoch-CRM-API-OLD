const defineDocumentComments = (sequelize, DataTypes) => {
  const DocumentComments = sequelize.define(
    "DocumentComments",
    {
      documentCommentId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      parentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: -1,
      },
      documentId: {
        type: DataTypes.INTEGER,
        references: { model: "Documents", key: "documentId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      xAxis: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      yAxis: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      comment: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      pageNumber: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isBold: {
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

  DocumentComments.associate = (models) => {
    DocumentComments.belongsTo(models.Document, {
      foreignKey: "documentId",
      as: "documentDetail",
    });
    DocumentComments.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return DocumentComments;
};

module.exports = defineDocumentComments;
