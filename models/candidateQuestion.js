const defineCandidateQuestion = (sequelize, DataTypes) => {
  const CandidateQuestion = sequelize.define(
    "CandidateQuestion",
    {
      candidateQuestionId: {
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
      interviewDetailId: {
        type: DataTypes.INTEGER,
        references: { model: "InterviewDetails", key: "interviewDetailId" },
      },
      question: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      answer: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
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

  CandidateQuestion.associate = (models) => {
    CandidateQuestion.belongsTo(models.User, {
      foreignKey: "interviewerId",
      as: "interviewerDetail",
    });
  };

  return CandidateQuestion;
};

module.exports = defineCandidateQuestion;
