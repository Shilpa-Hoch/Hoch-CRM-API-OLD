const defineEmployeeExperienceDetail = (sequelize, DataTypes) => {
  const EmployeeExperienceDetail = sequelize.define(
    "EmployeeExperienceDetail",
    {
      employeeId: {
        type: DataTypes.STRING,
        references: { model: "Employees", key: "employeeId" },
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      companyName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      designation: {
        type: DataTypes.STRING,
      },
      startDate: {
        type: DataTypes.DATE,
      },
      endDate: {
        type: DataTypes.DATE,
      },
      certificate: {
        type: DataTypes.STRING,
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

  return EmployeeExperienceDetail;
};
module.exports = defineEmployeeExperienceDetail;
