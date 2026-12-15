const defineEmployee = (sequelize, DataTypes) => {
  const Employee = sequelize.define(
    "Employee",
    {
      employeeId: {
        type: DataTypes.STRING,
        primaryKey: true,

        // type: DataTypes.INTEGER,
        // primaryKey: true,
        // autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      firstName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      lastName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      companyName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      profileImage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      mobileNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      joiningDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      resignationDate: {
        type: DataTypes.DATE,
      },
      departmentId: {
        type: DataTypes.INTEGER,
        references: { model: "Departments", key: "departmentId" },
      },
      designationId: {
        type: DataTypes.INTEGER,
        references: { model: "DesignationMasters", key: "designationId" },
      },
      address: {
        type: DataTypes.STRING,
      },
      gender: {
        type: DataTypes.STRING,
      },
      description: {
        type: DataTypes.TEXT("long"),
      },
      salary: {
        type: DataTypes.INTEGER,
      },
      isHr: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isResign: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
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
      hooks: {
        async beforeCreate(instance) {
          const sequenceName = "employee_sequence";
          const sequenceQuery = `UPDATE sequences SET value = LAST_INSERT_ID(value + 1) WHERE name = '${sequenceName}';`;
          const [result] = await sequelize.query(sequenceQuery);

          const sequenceNumber = result?.insertId?.toString().padStart(6, "0");
          instance.employeeId = `H_EMPL_${sequenceNumber}`;
        },
      },
    },
    {
      timestamps: true,
    }
  );

  Employee.associate = (models) => {
    Employee.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Employee.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
    Employee.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userName",
    });
    Employee.belongsTo(models.DesignationMaster, {
      foreignKey: "designationId",
      as: "designation",
    });
    Employee.hasOne(models.EmployeeWorkDetail, {
      foreignKey: "employeeId",
      as: "workDetail",
    });
    Employee.hasOne(models.EmployeePersonalDetail, {
      foreignKey: "employeeId",
      as: "personalInformation",
    });
    Employee.hasOne(models.EmployeeBankDetail, {
      foreignKey: "employeeId",
      as: "bankDetails",
    });
    Employee.hasMany(models.EmployeeEducationDetail, {
      foreignKey: "employeeId",
      as: "educationData",
    });
    Employee.hasMany(models.EmployeeExperienceDetail, {
      foreignKey: "employeeId",
      as: "experienceData",
    });
    Employee.hasMany(models.EmployeeDocument, {
      foreignKey: "employeeId",
      as: "documentData",
    });
    Employee.belongsTo(models.Department, {
      foreignKey: "departmentId",
      as: "department",
    });
    Employee.hasMany(models.EmployeeLanguageDetail, {
      foreignKey: "employeeId",
      as: "employeeLanguageDetail",
    });
  };
  return Employee;
};

module.exports = defineEmployee;
