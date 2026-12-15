const {
  EmployeeSalary,
  User,
  EmployeeSalaryCreditAllowance,
  EmployeeSalaryDebitAllowance,
  EmployeeSalaryDetail,
  DesignationMaster,
  Employee,
  EmployeeBankDetail,
  EmployeeSalaryPackage,
  Company,
  AdditionalAllowance,
} = require("../../config/database");
const moment = require("moment/moment");
const { paginate } = require("../../common/pagination");
const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { createSalary } = require("../../common/salaryCron");
const { generateResignedEmployeeSalary, createResignEmpSalary } = require("../../common/resignedEmployeeSalary");

module.exports.getSalaries = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;
    const authUser = req?.user;

    const sort = req?.query?.sortedColumn || "employeeSalaryId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const search = req?.query?.search;
    const userIds = req?.query?.userIds ? req.query.userIds.split(",") : null; // Handle multiple userIds
    const months = req?.query?.months ? req.query.months.split(",") : null; // Handle multiple months
    const status = req?.query?.status;

    let query = {
      companyId: req?.user?.companyId,
      status: true,
    };

    if (search) {
      query[Op.or] = [
        { employeeSalaryId: { [Op.like]: "%" + search + "%" } },
        { month: { [Op.like]: "%" + search + "%" } },
        { salaryAmount: { [Op.like]: "%" + search + "%" } },
        { debitAmountTotal: { [Op.like]: "%" + search + "%" } },
        { payAmount: { [Op.like]: "%" + search + "%" } },
        // { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        // { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
      ];
    }

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
      query["isPaid"] = true;
    } else {
      if (userIds && userIds.length > 0) {
        query["userId"] = { [Op.in]: userIds };
      } else {
        query["userId"] = { [Op.not]: null }; // Or handle properly if userIds are missing
      }
    }

    // Filter by months if provided
    if (months && months.length > 0) {
      query["month"] = { [Op.in]: months };
    }

    // Additional filters can be added as needed, e.g., status
    if (status) {
      query["status"] = status;
    }

    const employeeSalaries = await EmployeeSalary.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["isActive", "designationId", "employeeId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["designationLabelId", "name"],
                },
                {
                  model: EmployeeBankDetail,
                  as: "bankDetails",
                  attributes: ["bankName", "accountNo", "panNo"],
                },
              ],
            },
          ],
        },
        {
          model: EmployeeSalaryDetail,
          as: "employeeSalaryDetails",
          attributes: ["percentage", "name", "amount", "allowanceType", "employeeSalaryDetailId"],
        },
      ],
      order: [[sort, sortOrder]], // Sorting logic
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: employeeSalaries?.rows,
      count: employeeSalaries?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSalariesForPayAndRegenerate = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const authUser = req?.user;
    const userId = req?.query?.userId;

    const sort = req?.query?.sortedColumn || "employeeSalaryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {
      companyId: req?.user?.companyId,
      isPaid: false,
      status: true,
    };

    let date = new Date();

    // If a date is provided, use that date, otherwise, default to the last month
    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    } else {
      // Set the date to the last month
      date.setMonth(date.getMonth() - 1);
    }

    query["salaryDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (userId) {
      query["userId"] = userId;
    }

    const employeeSalaries = await EmployeeSalary.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["isActive", "designationId", "employeeId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["designationLabelId", "name"],
                },
                {
                  model: EmployeeBankDetail,
                  as: "bankDetails",
                  attributes: ["bankName", "accountNo", "panNo"],
                },
              ],
            },
          ],
        },
        {
          model: EmployeeSalaryDetail,
          as: "employeeSalaryDetails",
          attributes: ["percentage", "name", "amount", "allowanceType", "employeeSalaryDetailId"],
          where: {
            status: true,
          },
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...employeeSalaries?.rows],
      count: employeeSalaries?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSalariesForPayAndRegenerateAndExport = async (req, res) => {
  try {
    const authUser = req?.user;
    const userId = req?.query?.userId;

    const sort = req?.query?.sortedColumn || "employeeSalaryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {
      companyId: req?.user?.companyId,
      isPaid: false,
      status: true,
    };

    let date = new Date();

    // If a date is provided, use that date, otherwise, default to the last month
    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    } else {
      // Set the date to the last month
      date.setMonth(date.getMonth() - 1);
    }

    query["salaryDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (userId) {
      query["userId"] = userId;
    }

    const employeeSalaries = await EmployeeSalary.findAndCountAll({
      distinct: true,
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["isActive", "designationId", "employeeId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["designationLabelId", "name"],
                },
                {
                  model: EmployeeBankDetail,
                  as: "bankDetails",
                  attributes: ["bankName", "accountNo", "panNo"],
                },
              ],
            },
          ],
        },
        {
          model: EmployeeSalaryDetail,
          as: "employeeSalaryDetails",
          attributes: ["percentage", "name", "amount", "allowanceType", "employeeSalaryDetailId"],
          where: {
            status: true,
          },
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      data: [...employeeSalaries?.rows],
      count: employeeSalaries?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getRemainingSalariesGenerateEmployee = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;

    const sort = req?.query?.sortedColumn || "userId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    // Default to the last month unless a date is provided in the request
    let date = new Date();
    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    } else {
      date.setMonth(date.getMonth() - 1);
    }

    const month = moment(date).format("MMM");
    // Filter to exclude users with generated salary in the selected month
    const salaryFilter = {
      month: month,
      companyId: req?.user?.companyId,
      status: true,
    };
    const generatedEmployee = await EmployeeSalary.findAll({
      where: salaryFilter,
    });

    const generatedEmployeeIds = generatedEmployee?.map((val) => val?.dataValues?.userId);

    let query = {
      companyId: req?.user?.companyId,
      status: true,
      userId: { [Op.notIn]: generatedEmployeeIds },
    };

    let employeeQuery = {
      isResign: false,
    };

    const dateToCheck = moment(date);
    // console.log("date:", date);

    // Check if the date has the same month and year as the current date
    if (dateToCheck.isSame(moment(), "month") && dateToCheck.isSame(moment(), "year")) {
      employeeQuery.isResign = true;

      // Check if resignationDate is within the current month
      const startOfMonth = dateToCheck.startOf("month").toDate();
      const endOfMonth = dateToCheck.endOf("month").toDate();

      employeeQuery.resignationDate = {
        [Op.between]: [startOfMonth, endOfMonth],
      };
    }

    // Find users with no salary generated in the selected month
    const users = await EmployeeSalaryPackage.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      attributes: ["userId", "startDate", "employeeSalaryPackageId", "companyId"],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
          required: true, // Ensure only packages with a matching User are returned
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["isActive", "isResign", "resignationDate", "userId"],
              where: employeeQuery,
              required: true, // Ensure only users with a matching Employee record are returned
            },
          ],
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...users?.rows],
      count: users?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSalariesHistory = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const userId = req?.query?.userId;

    const sort = req?.query?.sortedColumn || "employeeSalaryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {
      companyId: req?.user?.companyId,
      isPaid: false,
      status: false,
      userId: userId,
    };

    let date = new Date();

    // If a date is provided, use that date, otherwise, default to the last month
    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    } else {
      // Set the date to the last month
      date.setMonth(date.getMonth() - 1);
    }

    query["salaryDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (userId) {
      query["userId"] = userId;
    }

    const employeeSalaries = await EmployeeSalary.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["isActive", "designationId", "employeeId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["designationLabelId", "name"],
                },
                {
                  model: EmployeeBankDetail,
                  as: "bankDetails",
                  attributes: ["bankName", "accountNo", "panNo"],
                },
              ],
            },
          ],
        },
        {
          model: EmployeeSalaryDetail,
          as: "employeeSalaryDetails",
          attributes: ["percentage", "name", "amount", "allowanceType", "employeeSalaryDetailId"],
          where: {
            status: true,
          },
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...employeeSalaries?.rows],
      count: employeeSalaries?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSalary = async (req, res) => {
  const employeeSalaryId = req.params.id;
  try {
    if (!employeeSalaryId) {
      return res.status(400).send({ error: "EmployeeSalary Id Not Found" });
    }
    const employeeSalary = await EmployeeSalary.findOne({
      where: {
        employeeSalaryId: employeeSalaryId,
        status: true,
      },
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        // {
        //   model: EmployeeSalaryCreditAllowance,
        //   as: "employeeSalaryCreditAllowanceDetails",
        //   attributes: [
        //     "percentage",
        //     "name",
        //     "employeeSalaryCreditAllowanceId",
        //     "salaryCreditMasterId",
        //   ],
        //   where: {
        //     status: true,
        //   },
        // },
        // {
        //   model: EmployeeSalaryDebitAllowance,
        //   as: "employeeSalaryDebitAllowanceDetails",
        //   attributes: [
        //     "percentage",
        //     "name",
        //     "amount",
        //     "employeeSalaryDebitAllowanceId",
        //     "salaryDebitMasterId",
        //   ],
        //   where: {
        //     status: true,
        //   },
        // },
      ],
    });
    return res.status(200).json({ status: 200, data: employeeSalary });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.paySalary = async (req, res) => {
  try {
    const employeeSalaryIds = req?.body?.employeeSalaryIds;

    const updateData = {
      updatedBy: req?.user?.userId,
      isPaid: true,
      paidDate: new Date(),
    };

    const employeeSalaryDetails = await EmployeeSalary.findAll({
      where: {
        employeeSalaryId: employeeSalaryIds,
      },
      attributes: ["employeeSalaryPackageId"],
    });
    const updatedSalary = await EmployeeSalary.update(updateData, {
      where: {
        employeeSalaryId: employeeSalaryIds,
      },
    });

    const employeeSalaryPackageIds = employeeSalaryDetails.map((sal) => sal.dataValues.employeeSalaryPackageId);
    const updatedSalaryPackage = await EmployeeSalaryPackage.update(
      { isPaid: true, updatedBy: req?.user?.userId },
      {
        where: {
          employeeSalaryPackageId: employeeSalaryPackageIds,
          isPaid: false,
          status: true,
        },
      }
    );

    const employeeSalaryAllDetails = await EmployeeSalaryDetail.findAll({
      where: {
        employeeSalaryId: employeeSalaryIds,
        allowanceType: "credit",
      },
      attributes: ["additionalAllowanceId"],
    });

    const additionalAllowanceIds = employeeSalaryAllDetails.map((sal) => sal.dataValues.additionalAllowanceId);

    const updatedAdditionalAllowance = await AdditionalAllowance.update(
      { paymentDate: new Date(), paymentStatus: "completed" },
      {
        where: {
          additionalAllowanceId: additionalAllowanceIds,
        },
      }
    );
    return res.status(200).json({ status: 200, data: updatedSalary });
  } catch (error) {
    console.error("Error pay salary:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.regenerateSalary = async (req, res) => {
  try {
    const employeeSalaryIds = req?.body?.employeeSalaryIds;
    const userIds = req?.body?.userIds;
    const selectedMonth = req?.body?.selectedMonth;

    const company = await Company.findOne({
      where: { status: true, isActive: true, companyId: req?.user?.companyId },
    });

    const usersSalaryPackage = await EmployeeSalaryPackage.findAll({
      where: {
        companyId: company?.companyId,
        status: true,
        userId: userIds,
      },
      include: [
        {
          model: EmployeeSalaryCreditAllowance,
          as: "employeeSalaryCreditAllowanceDetails",
          attributes: ["name", "creditAmount", "percentage", "employeeSalaryCreditAllowanceId"],
          where: {
            status: true,
          },
        },
        {
          model: EmployeeSalaryDebitAllowance,
          as: "employeeSalaryDebitAllowanceDetails",
          attributes: ["name", "debitAmount", "percentage", "employeeSalaryDebitAllowanceId"],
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
          employeeSalaryId: employeeSalaryIds,
        },
      }
    );

    const createdSalary = await createSalary(usersSalaryPackage, company, true, selectedMonth);

    return res.status(200).json({ status: 200, data: usersSalaryPackage });
  } catch (error) {
    console.error("Error regenerate salary:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.generateRemainingEmployeeSalary = async (req, res) => {
  try {
    const userId = req?.body?.userId;
    const selectedMonth = req?.body?.selectedMonth;

    const company = await Company.findOne({
      where: { status: true, isActive: true, companyId: req?.user?.companyId },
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
          attributes: ["name", "creditAmount", "percentage", "employeeSalaryCreditAllowanceId"],
          where: {
            status: true,
          },
        },
        {
          model: EmployeeSalaryDebitAllowance,
          as: "employeeSalaryDebitAllowanceDetails",
          attributes: ["name", "debitAmount", "percentage", "employeeSalaryDebitAllowanceId"],
          where: {
            status: true,
          },
        },
      ],
    });

    const createdSalary = await createSalary(usersSalaryPackage, company, false, selectedMonth);

    return res.status(200).json({ status: 200, data: usersSalaryPackage });
  } catch (error) {
    console.error("Error generate remaining employee salary:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.generateResignedEmployeeSalaryForCurrentMonth = async (req, res) => {
  try {
    const authUser = req?.user;
    const userId = req?.body?.userId;
    const companyId = authUser?.companyId;

    const createdSalary = await generateResignedEmployeeSalary(userId, companyId);

    return res.status(200).json({ status: 200, data: createdSalary });
  } catch (error) {
    console.error("Error generate resinged employee salary:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.regenerateResignedEmployeeSalaryForCurrentMonth = async (req, res) => {
  try {
    const employeeSalaryIds = req?.body?.employeeSalaryIds;
    const userIds = req?.body?.userIds;

    const company = await Company.findOne({
      where: { status: true, isActive: true, companyId: req?.user?.companyId },
    });

    const usersSalaryPackage = await EmployeeSalaryPackage.findAll({
      where: {
        companyId: company?.companyId,
        status: true,
        userId: { [Op.in]: userIds },
      },
      include: [
        {
          model: EmployeeSalaryCreditAllowance,
          as: "employeeSalaryCreditAllowanceDetails",
          attributes: ["name", "creditAmount", "percentage", "employeeSalaryCreditAllowanceId"],
          where: {
            status: true,
          },
        },
        {
          model: EmployeeSalaryDebitAllowance,
          as: "employeeSalaryDebitAllowanceDetails",
          attributes: ["name", "debitAmount", "percentage", "employeeSalaryDebitAllowanceId"],
          where: {
            status: true,
          },
        },
        {
          model: Employee,
          as: "employeeDetails",
          attributes: ["resignationDate"],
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
          employeeSalaryId: employeeSalaryIds,
        },
      }
    );

    const createdSalary = await createResignEmpSalary(usersSalaryPackage, company, true);

    return res.status(200).json({ status: 200, data: usersSalaryPackage });
  } catch (error) {
    console.error("Error regenerate salary:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.regenerateAllEmployeeSalary = async (req, res) => {
  try {
    const selectedMonth = req?.body?.selectedMonth;
    const month = moment(selectedMonth).format("MMM");

    const company = await Company.findOne({
      where: { status: true, isActive: true, companyId: req?.user?.companyId },
    });

    const usersSalaryPackage = await EmployeeSalaryPackage.findAll({
      where: {
        companyId: company?.companyId,
        status: true,
      },
      include: [
        {
          model: EmployeeSalaryCreditAllowance,
          as: "employeeSalaryCreditAllowanceDetails",
          attributes: ["name", "creditAmount", "percentage", "employeeSalaryCreditAllowanceId"],
          where: {
            status: true,
          },
        },
        {
          model: EmployeeSalaryDebitAllowance,
          as: "employeeSalaryDebitAllowanceDetails",
          attributes: ["name", "debitAmount", "percentage", "employeeSalaryDebitAllowanceId"],
          where: {
            status: true,
          },
        },
      ],
    });

    const employeeSalaryPackageIds = usersSalaryPackage.map((data) => data.employeeSalaryPackageId);
    const getEmployeeSalary = await EmployeeSalary.findAll({
      where: {
        companyId: company?.companyId,
        status: true,
        isPaid: false,
        employeeSalaryPackageId: employeeSalaryPackageIds,
        month: month,
      },
    });
    let employeeSalaryIds = getEmployeeSalary.map((data) => data.employeeSalaryId);

    const updateEmployeeSalary = await EmployeeSalary.destroy({
      where: {
        companyId: company?.companyId,
        status: true,
        isPaid: false,
        employeeSalaryId: employeeSalaryIds,
        month: month,
      },
    });

    const updateEmployeeSalaryDetail = await EmployeeSalaryDetail.destroy({
      where: {
        companyId: company?.companyId,
        status: true,
        employeeSalaryId: employeeSalaryIds,
      },
    });

    const createdSalary = await createSalary(usersSalaryPackage, company, false, selectedMonth);

    return res.status(200).json({ status: 200, data: usersSalaryPackage });
  } catch (error) {
    console.error("Error regenerate salary:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
