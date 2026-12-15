const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");

const { BillTermsAndCondition, User } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createBillTermsAndCondition = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    const billTermsAndCondition = await BillTermsAndCondition.findOne({
      where: {
        name: data?.name,
        status: true,
      },
    });

    if (billTermsAndCondition) {
      return res.status(409).json({ error: "Bill terms and condition already exists" });
    }

    const newBillTermsAndCondition = await BillTermsAndCondition.create(data);
    return res.status(200).json({ status: 200, data: newBillTermsAndCondition });
  } catch (error) {
    console.error("Error creating billTermsAndCondition:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getBillTermsAndConditionWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "billTermsAndConditionId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {};

    const billTermsAndConditions = await BillTermsAndCondition.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...billTermsAndConditions?.rows],
      count: billTermsAndConditions?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllBillTermsAndCondition = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "billTermsAndConditionId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const allBillTermsAndConditions = await BillTermsAndCondition.findAll({
      where: {
        status: true,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allBillTermsAndConditions });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getBillTermsAndCondition = async (req, res) => {
  const billTermsAndConditionId = req.params.id;
  try {
    if (!billTermsAndConditionId) {
      return res.status(400).send({ error: "BillTermsAndCondition Id Not Found" });
    }
    const billTermsAndCondition = await BillTermsAndCondition.findOne({
      where: {
        billTermsAndConditionId: billTermsAndConditionId,
        status: true,
      },
    });
    return res.status(200).json({ status: 200, data: billTermsAndCondition });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateBillTermsAndCondition = async (req, res) => {
  const billTermsAndConditionId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const billTermsAndCondition = await BillTermsAndCondition.findByPk(billTermsAndConditionId);
    if (!billTermsAndCondition) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await BillTermsAndCondition.findOne({
      where: {
        billTermsAndConditionId: { [Op.ne]: billTermsAndConditionId },
        name: data?.name,
        status: true,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Bill terms and condition already exists" });
    }

    const updatedCategory = await BillTermsAndCondition.update(data, {
      where: {
        billTermsAndConditionId: billTermsAndConditionId,
      },
    }).then(() => {
      return BillTermsAndCondition.findByPk(billTermsAndConditionId);
    });
    return res.status(200).json({ status: 200, data: updatedCategory });
  } catch (error) {
    console.error("Error update billTermsAndCondition:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateBillTermsAndConditionStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "BillTermsAndCondition Status is required/invalid" });
    }

    let billTermsAndConditionIds = req.body.billTermsAndConditionIds;
    const updatedData = await BillTermsAndCondition.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          billTermsAndConditionId: billTermsAndConditionIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update status billTermsAndCondition:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
