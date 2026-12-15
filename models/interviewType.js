const defineInterviewType = (sequelize, DataTypes) => {
  const InterviewType = sequelize.define(
    "InterviewType",
    {
      interviewTypeId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      interviewType: {
        type: DataTypes.STRING,
        allowNull: false,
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
      timestamps: true,
    }
  );

  InterviewType.associate = (models) => {
    InterviewType.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
  };
  return InterviewType;
};

module.exports = defineInterviewType;
