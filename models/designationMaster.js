const defineDesignationMaster = (sequelize, DataTypes) => {
  const DesignationMaster = sequelize.define(
    "DesignationMaster",
    {
      designationId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      designationLabelId: {
        type: DataTypes.INTEGER,
        references: { model: "DesignationLabels", key: "designationLabelId" },
      },
      refLabelId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      name: {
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

  DesignationMaster.associate = (models) => {
    DesignationMaster.belongsTo(models.DesignationLabel, {
      foreignKey: "designationLabelId",
      as: "designationLabel",
    });
    DesignationMaster.hasMany(models.Employee, {
      foreignKey: "designationId",
      as: "employees",
    });
  };
  return DesignationMaster;
};

module.exports = defineDesignationMaster;
