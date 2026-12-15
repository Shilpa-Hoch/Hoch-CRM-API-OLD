const defineUser = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "User",
    {
      userId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      firstName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      lastName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      accessToken: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      userType: {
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
      isHr: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isOnline: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      lastSeenDate: {
        type: DataTypes.DATE,
      },
      isAdmin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSuperAdmin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isFirstLogin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      currentSession: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      otp: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isTwoFactorAuthenticateEnable: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      expirationTime: {
        type: DataTypes.DATE,
      },
      vArchivedUser: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      vArchivedGroup: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      isChatbotAssistance: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isAllowMultipleLogin: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      timestamps: true,
    }
  );

  User.associate = (models) => {
    User.hasOne(models.Employee, {
      foreignKey: "userId",
      as: "employeeData",
    });
    User.hasOne(models.EmployeeWorkDetail, {
      foreignKey: "userId",
      as: "employeeWorkDetails",
    });
    User.hasMany(models.Attendance, {
      foreignKey: "userId",
      as: "attendanceData",
    });
    User.hasMany(models.EmployeeSalary, {
      foreignKey: "userId",
      as: "generatedSalaries",
    });
    User.hasMany(models.Leave, {
      foreignKey: "userId",
      as: "leaveData",
    });
    User.hasMany(models.EmployeeDSR, {
      foreignKey: "userId",
      as: "dsrData",
    });
    User.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "companyDetail",
    });
  };
  return User;
};

module.exports = defineUser;
