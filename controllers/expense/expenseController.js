const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const moment = require("moment/moment");
const { Expenses, User, Supplier, Client, Unit, Tds, Percentage, ExpenseCode, ExpensesDetail } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getExpenses = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "expenseId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const unitId = req.query.unitId;
    const expenseCodeId = req.query.expenseCodeId;
    const supplierId = req.query.supplierId;
    const clientId = req.query.clientId;
    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const authUser = req?.user;

    let order = [sort, sortOrder];

    let query = {
      status: true,
      companyId: authUser.companyId,
    };

    if (unitId) {
      query["unitId"] = unitId;
    }

    if (expenseCodeId) {
      query["expenseCodeId"] = expenseCodeId;
    }

    if (clientId) {
      query["clientId"] = clientId;
    }

    if (supplierId) {
      query["supplierId"] = supplierId;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const expenses = await Expenses.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: ExpenseCode,
          as: "expenseCodeDetail",
          attributes: ["expenseName", "expenseCodeId"],
        },
        {
          model: Supplier,
          as: "supplierDetail",
          attributes: ["supplierCompanyName", "supplierId"],
        },
        {
          model: Client,
          as: "clientDetail",
          attributes: ["clientCompanyName", "clientId"],
        },
        {
          model: Unit,
          as: "unitDetail",
          attributes: ["unitName", "unitId"],
        },
        {
          model: Tds,
          as: "tdsDetail",
          attributes: ["tdsSection", "percentageId"],
          include: [
            {
              model: Percentage,
              as: "percentageDetail",
              attributes: ["percentage"],
            },
          ],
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
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...expenses?.rows],
      count: expenses?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getExpense = async (req, res) => {
  const expenseId = req?.params?.id;
  try {
    const authUser = req?.user;

    let query = {
      status: true,
      companyId: authUser.companyId,
      expenseId: expenseId,
    };

    const expense = await Expenses.findOne({
      where: query,
      include: [
        {
          model: ExpensesDetail,
          as: "expensesDetails",
          where: { status: true },
          required: false,
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: expense,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createExpense = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    if (req?.files?.expenseFile?.length) {
      data.expenseFile = req.files.expenseFile[0].location;
    }
    const newData = await Expenses.create(data);

    if (data?.expenseDetails?.length) {
      for (let detail of JSON.parse(data?.expenseDetails)) {
        detail.expenseId = newData?.expenseId;
        detail.companyId = req?.user?.companyId;
        detail.createdBy = detail.updatedBy = req?.user?.userId;

        let newExpensesDetailData = await ExpensesDetail.create(detail);
      }
    }

    return res.status(200).json({
      status: 200,
      // data: newData,
    });
  } catch (error) {
    console.error("Error creating expense:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateExpense = async (req, res) => {
  const expenseId = req?.params?.id;
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.updatedBy = req?.user?.userId;

    if (req?.files?.expenseFile?.length) {
      data.expenseFile = req.files.expenseFile[0].location;
    }

    const updatedData = await Expenses.update(data, {
      where: {
        expenseId: expenseId,
      },
    });

    if (JSON.parse(data?.expenseDetails?.length)) {
      for (let detail of JSON.parse(data?.expenseDetails)) {
        if (detail?.expenseDetailId) {
          detail.updatedBy = req?.user?.userId;
          let updateExpensesDetailData = await ExpensesDetail.update(detail, {
            where: {
              expenseDetailId: detail?.expenseDetailId,
              expenseId: expenseId,
            },
          });
        } else {
          detail.expenseId = expenseId;
          data.companyId = req?.user?.companyId;
          detail.createdBy = detail.updatedBy = req?.user?.userId;

          let newExpensesDetailData = await ExpensesDetail.create(detail);
        }
      }
    }

    return res.status(200).json({
      status: 200,
      data: updatedData,
    });
  } catch (error) {
    console.error("Error update expense:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteExpense = async (req, res) => {
  const expenseId = req.params.id;
  try {
    const exepense = await Expenses.findByPk(expenseId);
    if (!exepense) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await Expenses.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          expenseId: expenseId,
        },
      }
    ).then(() => {
      return Expenses.findByPk(expenseId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete expense:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteExpenseDetail = async (req, res) => {
  const expenseDetailId = req.params.id;
  try {
    const exepenseDetail = await ExpensesDetail.findByPk(expenseDetailId);
    if (!exepenseDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await ExpensesDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          expenseDetailId: expenseDetailId,
        },
      }
    ).then(() => {
      return ExpensesDetail.findByPk(expenseDetailId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete expense detail:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateExpenseStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Expense Status is required/invalid" });
    }

    let expenseIds = req.body.expenseIds;
    const updatedData = await Expenses.update(
      { isActive: status, updatedBy: req?.user?.userId },
      {
        where: {
          expenseId: expenseIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update expense status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
