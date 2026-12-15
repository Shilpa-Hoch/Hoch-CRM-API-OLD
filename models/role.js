const defineFormMaster = (sequelize, DataTypes) => {
  const FormMaster = sequelize.define(
    "FormMaster",
    {
      roleId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      formName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      linkurl: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      linkName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      parentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: -1,
      },
      icon: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      isDisplayCrmManage: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isDefaultDisplay: {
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

  FormMaster.associate = (models) => {
    FormMaster.belongsTo(models.FormMaster, {
      foreignKey: "parentId",
      as: "masterForm",
    });
    FormMaster.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    FormMaster.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return FormMaster;
};

module.exports = defineFormMaster;
