const defineFormAccess = (sequelize, DataTypes) => {
  const FormAccess = sequelize.define(
    "FormAccess",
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
      roleId: {
        type: DataTypes.INTEGER,
        references: { model: "FormMasters", key: "roleId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      isAdd: {
        type: DataTypes.CHAR,
      },
      isEdit: {
        type: DataTypes.CHAR,
      },
      isView: {
        type: DataTypes.CHAR,
      },
      isDelete: {
        type: DataTypes.CHAR,
      },
      isList: {
        type: DataTypes.CHAR,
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

  FormAccess.associate = (models) => {
    FormAccess.belongsTo(models.FormMaster, {
      foreignKey: "roleId",
      as: "formMaster",
    });

    FormAccess.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    FormAccess.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return FormAccess;
};
module.exports = defineFormAccess;
