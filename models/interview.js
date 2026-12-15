const defineInterview = (sequelize, DataTypes) => {
  const Interview = sequelize.define(
    "Interview",
    {
      interviewId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      cc: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      interviewTypeId: {
        type: DataTypes.INTEGER,
        references: { model: "InterviewTypes", key: "interviewTypeId" },
      },
      applicationId: {
        type: DataTypes.INTEGER,
        references: { model: "JobApplications", key: "applicationId" },
      },
      interviewDate: {
        type: DataTypes.DATEONLY,
      },
      startTime: {
        type: DataTypes.DATE,
      },
      endTime: {
        type: DataTypes.DATE,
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
  Interview.associate = (models) => {
    Interview.belongsTo(models.JobApplication, {
      foreignKey: "applicationId",
      as: "applicationData",
    });
    Interview.hasOne(models.InterviewDetail, {
      foreignKey: "interviewId",
      as: "interviewDetailData",
    });
    Interview.belongsTo(models.InterviewType, {
      foreignKey: "interviewTypeId",
      as: "interviewTypeDetails",
    });
  };
  return Interview;
};
module.exports = defineInterview;
