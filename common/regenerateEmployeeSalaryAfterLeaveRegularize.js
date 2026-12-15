const {
  EmployeeSalary,
  Company,
  EmployeeSalaryPackage,
  EmployeeSalaryDebitAllowance,
  EmployeeSalaryCreditAllowance,
} = require("../config/database");
const moment = require("moment-timezone");
const { createSalary } = require("./salaryCron");
const { addErrorHandling } = require("./errorHandling");

module.exports.reGenerateEmployeeSalaryAfterLeaveRegularize = async (
  userId,
  selectedMonth,
  companyId,
  req
) => {
  try {
    const month = moment(selectedMonth).format("MMM");

    const foundSalary = await EmployeeSalary.findOne({
      where: {
        status: true,
        companyId: companyId,
        month: month,
        userId: userId,
      },
    });
    if (foundSalary) {
      const company = await Company.findOne({
        where: { status: true, isActive: true, companyId: companyId },
      });

      const usersSalaryPackage = await EmployeeSalaryPackage.findAll({
        where: {
          companyId: company?.companyId,
          status: true,
          userId: userId,
        },
        include: [
          {
            model: EmployeeSalaryCreditAllowance,
            as: "employeeSalaryCreditAllowanceDetails",
            attributes: [
              "name",
              "creditAmount",
              "percentage",
              "employeeSalaryCreditAllowanceId",
            ],
            where: {
              status: true,
            },
          },
          {
            model: EmployeeSalaryDebitAllowance,
            as: "employeeSalaryDebitAllowanceDetails",
            attributes: [
              "name",
              "debitAmount",
              "percentage",
              "employeeSalaryDebitAllowanceId",
            ],
            where: {
              status: true,
            },
          },
        ],
      });

      const updateEmployeeSalary = await EmployeeSalary.update(
        { status: false, updatedBy: req?.user?.userId },
        {
          where: {
            companyId: company?.companyId,
            status: true,
            userId: userId,
            employeeSalaryId: foundSalary?.employeeSalaryId,
          },
        }
      );

      const createdSalary = await createSalary(
        usersSalaryPackage,
        company,
        true,
        selectedMonth
      );
      return;
    }

    return;
  } catch (error) {
    console.error(
      "Error reGenerate EmployeeSalary After Leave Regularize:",
      error
    );
    let newErr = addErrorHandling(req, error);
  }
};
