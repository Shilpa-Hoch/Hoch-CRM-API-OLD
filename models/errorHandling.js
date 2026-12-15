const defineErrorHandling = (sequelize, DataTypes) => {
  const ErrorHandling = sequelize.define(
    "ErrorHandling",
    {
      errorHandlingId: {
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
      method: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      apiEndPoint: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      parentId: {
        type: DataTypes.INTEGER,
        references: { model: "FormMasters", key: "roleId" },
      },
      roleId: {
        type: DataTypes.INTEGER,
        references: { model: "FormMasters", key: "roleId" },
      },
      queryParams: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      reqBody: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      errorMessage: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      errorDetail: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      isCronError: {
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

  ErrorHandling.associate = (models) => {
    ErrorHandling.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
    ErrorHandling.belongsTo(models.FormMaster, {
      foreignKey: "parentId",
      as: "moduleDetail",
      // onDelete: "SET NULL", // or "CASCADE"
    });
    ErrorHandling.belongsTo(models.FormMaster, {
      foreignKey: "roleId",
      as: "formDetail",
    });
    ErrorHandling.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
  };
  return ErrorHandling;
};

module.exports = defineErrorHandling;
