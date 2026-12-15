const defineInterviewDetail = (sequelize, DataTypes) => {
  const InterviewDetail = sequelize.define(
    "InterviewDetail",
    {
      interviewDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      interviewId: {
        type: DataTypes.INTEGER,
        references: { model: "Interviews", key: "interviewId" },
      },
      applicationId: {
        type: DataTypes.INTEGER,
        references: { model: "JobApplications", key: "applicationId" },
      },
      interviewerId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      interviewStatus: {
        type: DataTypes.STRING,
      },
      rating: {
        type: DataTypes.STRING,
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

  InterviewDetail.associate = (models) => {
    InterviewDetail.belongsTo(models.User, {
      foreignKey: "interviewerId",
      as: "interviewerDetail",
    });
    InterviewDetail.belongsTo(models.Interview, {
      foreignKey: "interviewId",
      as: "interview",
    });
    InterviewDetail.hasMany(models.InterviewQuestion, {
      foreignKey: "interviewDetailId",
      as: "interviewQuestionDetails",
    });
    InterviewDetail.hasMany(models.CandidateQuestion, {
      foreignKey: "interviewDetailId",
      as: "candidateQuestionDetails",
    });
  };

  return InterviewDetail;
};

module.exports = defineInterviewDetail;
