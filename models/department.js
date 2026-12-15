const defineDepartment = (sequelize, DataTypes) => {
  const Department = sequelize.define(
    "Department",
    {
      departmentId: {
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
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
        index: true, // Add an index to the userId column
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

  Department.associate = (models) => {
    Department.belongsTo(models.User, {
      foreignKey: "userId",
      as: "departmentHead",
    });
    Department.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Department.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    Department.hasMany(models.Employee, {
      foreignKey: "departmentId",
      as: "employees",
    });
  };

  return Department;
};

module.exports = defineDepartment;
