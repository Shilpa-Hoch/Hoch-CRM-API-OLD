const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { ExpenseCode } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getExpenseCodeWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "expenseCodeId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const expenseCodeDetails = await ExpenseCode.findAndCountAll({
      where: {},
      ...paginate({ page, pageSize }),
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...expenseCodeDetails?.rows],
      count: expenseCodeDetails?.count,
    });
  } catch (error) {
    console.error("Error get expenseCodeDetails:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllExpenseCodes = async (req, res) => {
  try {
    const expenseCodeDetails = await ExpenseCode.findAll({
      where: { status: true },
    });

    return res.status(200).json({
      status: 200,
      data: expenseCodeDetails,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getExpenseCode = async (req, res) => {
  try {
    const expenseCodeId = req.params.id;
    const expenseCode = await ExpenseCode.findOne({
      where: {
        expenseCodeId: expenseCodeId,
      },
    });

    if (expenseCode === null) {
      return res.status(404).send({
        status: 404,
        error: "ExpenseCode not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: expenseCode,
      });
    }
  } catch (error) {
    console.error("Error get expenseCode:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createExpenseCode = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.expenseName)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req.user.userId;

    const expenseFound = await ExpenseCode.findOne({
      where: {
        expenseName: data?.expenseName,
        status: true,
      },
    });

    if (expenseFound) {
      return res.status(409).json({ error: "ExpenseCode already exists" });
    }

    const newTds = await ExpenseCode.create(data);
    return res.status(200).send({ status: 200, data: newTds });
  } catch (error) {
    console.error("Error creating expenseCode:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateExpenseCode = async (req, res) => {
  try {
    const expenseCodeId = req.params.id;

    let data = req.body;

    if (!(data && data.expenseName)) {
      return res.status(400).send({ error: "All input is required" });
    }

    let expenseCode = await ExpenseCode.findByPk(expenseCodeId);

    if (expenseCode === null) {
      return res.status(404).send({
        status: 404,
        error: "ExpenseCode not found",
      });
    } else {
      data.updatedBy = req?.user?.userId;

      const checkAlreadyExists = await ExpenseCode.findOne({
        where: {
          expenseCodeId: { [Op.ne]: expenseCodeId },
          expenseName: data?.expenseName,
          status: true,
        },
      });

      if (checkAlreadyExists) {
        return res.status(409).json({ error: "ExpenseCode already exists" });
      }

      const updated = await ExpenseCode.update(data, {
        where: { expenseCodeId: expenseCodeId },
      }).then(() => {
        return ExpenseCode.findByPk(expenseCodeId);
      });

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update expenseCode:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateExpenseStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "ExpenseCode Status is required/invalid" });
    }

    let expenseCodeIds = req.body.expenseCodeIds;
    const updatedData = await ExpenseCode.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          expenseCodeId: expenseCodeIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update expenseCode status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
