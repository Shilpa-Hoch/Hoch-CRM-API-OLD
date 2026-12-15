const { EmployeeSalaryPackage, User, EmployeeSalaryCreditAllowance, EmployeeSalaryDebitAllowance } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getSalaryPackages = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;

    const sort = req?.query?.sortedColumn || "employeeSalaryPackageId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const userId = req?.query?.userId;
    const status = req?.query?.status;
    // let date = new Date();

    // if (req?.query?.date) {
    //   date = new Date(req?.query?.date);
    // }

    let query = {
      companyId: req?.user?.companyId,
    };

    // query["createdAt"] = {
    //   [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
    //   [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    // };

    if (userId) {
      query["userId"] = userId;
    }

    if (status?.toString() === "true") {
      query["status"] = true;
    }

    if (status?.toString() === "false") {
      query["status"] = false;
    }

    const employeeSalaryPackages = await EmployeeSalaryPackage.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: EmployeeSalaryCreditAllowance,
          as: "employeeSalaryCreditAllowanceDetails",
          attributes: ["percentage", "name", "employeeSalaryCreditAllowanceId", "salaryCreditMasterId"],
          where: {
            status: true,
          },
        },
        {
          model: EmployeeSalaryDebitAllowance,
          as: "employeeSalaryDebitAllowanceDetails",
          attributes: ["percentage", "name", "amount", "employeeSalaryDebitAllowanceId", "salaryDebitMasterId"],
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
      data: [...employeeSalaryPackages?.rows],
      count: employeeSalaryPackages?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSalaryPackage = async (req, res) => {
  const employeeSalaryPackageId = req.params.id;
  try {
    if (!employeeSalaryPackageId) {
      return res.status(400).send({ error: "EmployeeSalaryPackage Id Not Found" });
    }
    const employeeSalaryPackage = await EmployeeSalaryPackage.findOne({
      where: {
        employeeSalaryPackageId: employeeSalaryPackageId,
        status: true,
      },
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: EmployeeSalaryCreditAllowance,
          as: "employeeSalaryCreditAllowanceDetails",
          attributes: ["percentage", "name", "employeeSalaryCreditAllowanceId", "salaryCreditMasterId"],
          where: {
            status: true,
          },
        },
        {
          model: EmployeeSalaryDebitAllowance,
          as: "employeeSalaryDebitAllowanceDetails",
          attributes: ["percentage", "name", "amount", "employeeSalaryDebitAllowanceId", "salaryDebitMasterId"],
          where: {
            status: true,
          },
        },
      ],
    });
    return res.status(200).json({ status: 200, data: employeeSalaryPackage });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSalaryPackageByUserId = async (req, res) => {
  const userId = req.body.userId;
  try {
    if (!userId) {
      return res.status(400).send({ error: "User Id Not Found" });
    }
    const employeeSalaryPackage = await EmployeeSalaryPackage.findOne({
      where: {
        userId: userId,
        status: true,
      },
    });
    if (!employeeSalaryPackage) {
      return res.status(404).json({ status: 404, error: "User salary package not found" });
    }
    return res.status(200).json({ status: 200, data: employeeSalaryPackage });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.createEmployeeSalaryPackage = async (req, res) => {
  try {
    let data = req.body;
    if (!req?.body) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const employeeSalaryPackage = await EmployeeSalaryPackage.findOne({
      where: {
        userId: data?.userId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (employeeSalaryPackage) {
      return res.status(409).json({ error: "Salary package already exists" });
    }

    const newSalaryPackage = await EmployeeSalaryPackage.create(data);

    if (data?.employeeSalaryCreditAllowances?.length) {
      for (let addData of data?.employeeSalaryCreditAllowances) {
        addData["employeeSalaryPackageId"] = newSalaryPackage?.employeeSalaryPackageId;
        addData["createdBy"] = req?.user?.userId;
        addData["updatedBy"] = req?.user?.userId;
        addData["companyId"] = req?.user?.companyId;

        const newData = await EmployeeSalaryCreditAllowance.create(addData);
      }
    }

    if (data?.employeeSalaryDebitAllowances?.length) {
      for (let addData of data?.employeeSalaryDebitAllowances) {
        addData["employeeSalaryPackageId"] = newSalaryPackage?.employeeSalaryPackageId;
        addData["createdBy"] = req?.user?.userId;
        addData["updatedBy"] = req?.user?.userId;
        addData["companyId"] = req?.user?.companyId;

        const newData = await EmployeeSalaryDebitAllowance.create(addData);
      }
    }
    return res.status(200).json({ status: 200, data: newSalaryPackage });
  } catch (error) {
    console.error("Error creating employee salary package:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeSalaryPackage = async (req, res) => {
  const employeeSalaryPackageId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const salaryPackage = await EmployeeSalaryPackage.findByPk(employeeSalaryPackageId);
    if (!salaryPackage) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;
    if (data?.isIncrement) {
      const updatedSalaryPackage = await EmployeeSalaryPackage.update(
        { status: false, updatedBy: req?.user?.userId, endDate: data.endDate },
        {
          where: {
            employeeSalaryPackageId: employeeSalaryPackageId,
          },
        }
      ).then(() => {
        return EmployeeSalaryPackage.findByPk(employeeSalaryPackageId);
      });
      const incrementedSalaryPackage = await this.incrementEmployeeSalaryPackage(req);
      return res.status(200).json(incrementedSalaryPackage);
    } else {
      const updatedSalaryPackage = await EmployeeSalaryPackage.update(data, {
        where: {
          employeeSalaryPackageId: employeeSalaryPackageId,
        },
      }).then(() => {
        return EmployeeSalaryPackage.findByPk(employeeSalaryPackageId);
      });

      if (data?.employeeSalaryCreditAllowances?.length) {
        for (let detail of data?.employeeSalaryCreditAllowances) {
          if (detail?.employeeSalaryCreditAllowanceId) {
            detail.updatedBy = req?.user?.userId;
            let updatedData = await EmployeeSalaryCreditAllowance.update(detail, {
              where: {
                employeeSalaryCreditAllowanceId: detail?.employeeSalaryCreditAllowanceId,
              },
            });
          } else {
            detail["employeeSalaryPackageId"] = employeeSalaryPackageId;
            detail["createdBy"] = req?.user?.userId;
            detail["updatedBy"] = req?.user?.userId;
            detail["companyId"] = req?.user?.companyId;
            let newData = await EmployeeSalaryCreditAllowance.create(detail);
          }
        }
      }
      if (data?.employeeSalaryDebitAllowances?.length) {
        for (let detail of data?.employeeSalaryDebitAllowances) {
          if (detail?.employeeSalaryDebitAllowanceId) {
            detail.updatedBy = req?.user?.userId;
            let updatedData = await EmployeeSalaryDebitAllowance.update(detail, {
              where: {
                employeeSalaryDebitAllowanceId: detail?.employeeSalaryDebitAllowanceId,
              },
            });
          } else {
            detail["employeeSalaryPackageId"] = employeeSalaryPackageId;
            detail["createdBy"] = req?.user?.userId;
            detail["updatedBy"] = req?.user?.userId;
            detail["companyId"] = req?.user?.companyId;
            let newData = await EmployeeSalaryDebitAllowance.create(detail);
          }
        }
      }

      return res.status(200).json({ status: 200, data: updatedSalaryPackage });
    }
  } catch (error) {
    console.error("Error update salaryPackage:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.incrementEmployeeSalaryPackage = async (req) => {
  try {
    let data = req.body;

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;
    delete data.endDate;
    const newSalaryPackage = await EmployeeSalaryPackage.create(data);

    if (data?.employeeSalaryCreditAllowances?.length) {
      for (let addData of data?.employeeSalaryCreditAllowances) {
        addData["employeeSalaryPackageId"] = newSalaryPackage?.employeeSalaryPackageId;
        addData["createdBy"] = req?.user?.userId;
        addData["updatedBy"] = req?.user?.userId;
        addData["companyId"] = req?.user?.companyId;

        const newData = await EmployeeSalaryCreditAllowance.create(addData);
      }
    }

    if (data?.employeeSalaryDebitAllowances?.length) {
      for (let addData of data?.employeeSalaryDebitAllowances) {
        addData["employeeSalaryPackageId"] = newSalaryPackage?.employeeSalaryPackageId;
        addData["createdBy"] = req?.user?.userId;
        addData["updatedBy"] = req?.user?.userId;
        addData["companyId"] = req?.user?.companyId;

        const newData = await EmployeeSalaryDebitAllowance.create(addData);
      }
    }
    return { status: 200, data: newSalaryPackage };
  } catch (error) {
    console.error("Error increment employee salary package:", error);
    let newErr = addErrorHandling(req, error);
    return { error: "Internal server error" };
  }
};

module.exports.deleteEmployeeSalaryDebitAllowance = async (req, res) => {
  const employeeSalaryPackageId = req.params.id;
  const employeeSalaryDebitAllowanceId = req.params.employeeSalaryDebitAllowanceId;
  try {
    const salaryPackage = await EmployeeSalaryDebitAllowance.findByPk(employeeSalaryDebitAllowanceId);
    if (!salaryPackage) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await EmployeeSalaryDebitAllowance.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeSalaryPackageId: employeeSalaryPackageId,
          employeeSalaryDebitAllowanceId: employeeSalaryDebitAllowanceId,
        },
      }
    ).then(() => {
      return EmployeeSalaryDebitAllowance.findByPk(employeeSalaryDebitAllowanceId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete Employee Salary Debit Allowance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteEmployeeSalaryCreditAllowance = async (req, res) => {
  const employeeSalaryPackageId = req.params.id;
  const employeeSalaryCreditAllowanceId = req.params.employeeSalaryCreditAllowanceId;
  try {
    const salaryPackage = await EmployeeSalaryCreditAllowance.findByPk(employeeSalaryCreditAllowanceId);
    if (!salaryPackage) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await EmployeeSalaryCreditAllowance.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeSalaryPackageId: employeeSalaryPackageId,
          employeeSalaryCreditAllowanceId: employeeSalaryCreditAllowanceId,
        },
      }
    ).then(() => {
      return EmployeeSalaryCreditAllowance.findByPk(employeeSalaryCreditAllowanceId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete Employee Salary Credit Allowance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
