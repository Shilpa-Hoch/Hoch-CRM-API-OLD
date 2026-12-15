const defineCompany = (sequelize, DataTypes) => {
  const Company = sequelize.define(
    "Company",
    {
      companyId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      logoImage: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      logoImage2: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      adminEmail: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      adminFirstName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      adminLastName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      mobileNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      panNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      gstNo: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      countryId: {
        type: DataTypes.INTEGER,
        references: { model: "Countries", key: "countryId" },
      },
      stateId: {
        type: DataTypes.INTEGER,
        references: { model: "States", key: "stateId" },
      },
      cityId: {
        type: DataTypes.INTEGER,
        references: { model: "Cities", key: "cityId" },
      },
      pincode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      domainName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      dsrTime: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      website: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      workingYear: {
        //accounting/calender
        type: DataTypes.STRING,
        allowNull: true,
      },
      leavePolicy: {
        //monthly/yearly
        type: DataTypes.STRING,
        allowNull: true,
      },
      isLeaveCarryForward: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isPaidLeaveAllow: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isPlanActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isShowSMTPAlert: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      isAutoRenewal: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      timeZone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      scTimeInHr: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      scTimeInMin: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      empAlertTimeInHr: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      empAlertTimeInMin: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      adminAlertTimeInHr: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      adminAlertTimeInMin: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      isSendEmployeeSCNotification: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSendAdminSCNotification: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      reApplyAfterMonth: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      cvLimit: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      isAllowWindowsSCExe: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isAllowLinuxSCExe: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isAllowIOSSCExe: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSignup: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isSignUpCompanyApprove: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      isAllowMultipleLogin: {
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

  Company.associate = (models) => {
    Company.belongsTo(models.User, {
      targetKey: "email", // Reference User's email field
      foreignKey: "adminEmail", // Field in the Company table
      as: "adminDetail",
      constraints: false, // Avoid strict constraints to prevent errors
    });
    Company.hasMany(models.CompanyModule, {
      foreignKey: "companyId",
      as: "modules",
    });
    Company.hasMany(models.CronSetting, {
      foreignKey: "companyId",
      as: "cronSettings",
    });
    Company.hasMany(models.CronHistory, {
      foreignKey: "companyId",
      as: "cronHistories",
    });
    Company.belongsTo(models.Country, {
      foreignKey: "countryId",
      as: "countryDetail",
    });
    Company.belongsTo(models.State, {
      foreignKey: "stateId",
      as: "stateDetail",
    });
    Company.belongsTo(models.City, {
      foreignKey: "cityId",
      as: "cityDetail",
    });
    Company.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    Company.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return Company;
};

module.exports = defineCompany;
