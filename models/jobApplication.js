const defineJobApplication = (sequelize, DataTypes) => {
  const JobApplication = sequelize.define(
    "JobApplication",
    {
      applicationId: {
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
      },
      email: {
        type: DataTypes.STRING,
      },
      contact: {
        type: DataTypes.STRING,
      },
      description: {
        type: DataTypes.STRING,
      },
      designation: {
        type: DataTypes.STRING,
      },
      experience: {
        type: DataTypes.STRING,
      },
      applicationStatus: {
        type: DataTypes.STRING,
        defaultValue: "pending",
      },
      document: {
        type: DataTypes.STRING,
      },
      linkedInProfileLink: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      jobTitle: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      address: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      skillAndLang: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      hobbies: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      careerGoal: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      manualAdd: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      reApply: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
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
  JobApplication.associate = (models) => {
    JobApplication.hasMany(models.Interview, {
      foreignKey: "applicationId",
      as: "interview",
    });
    JobApplication.hasMany(models.CandidateExperienceDetail, {
      foreignKey: "applicationId",
      as: "candidateExperienceDetails",
    });

    // JobApplication.hasMany(models.Interview, {
    //   foreignKey: "applicationId",
    //   as: "interview",
    // });
    JobApplication.hasMany(models.InterviewDetail, {
      foreignKey: "applicationId",
      as: "interviewDetails",
    });
  };
  return JobApplication;
};
module.exports = defineJobApplication;
