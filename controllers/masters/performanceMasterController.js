const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { PerformanceMaster } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getPerformanceMasterWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;

    const sort = req?.query?.sortedColumn || "order";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let order = [sort, sortOrder];

    const performanceMasters = await PerformanceMaster.findAndCountAll({
      where: { companyId: req?.user?.companyId },
      ...paginate({ page, pageSize }),
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...performanceMasters?.rows],
      count: performanceMasters?.count,
    });
  } catch (error) {
    console.error("Error get performanceMasters:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllPerformanceMaster = async (req, res) => {
  try {
    const authUser = req?.user;

    let query = { status: true, companyId: req?.user?.companyId };

    if (!authUser?.isAdmin) {
      if (authUser.isHr) {
        query["role"] = "hr";
      } else {
        query["role"] = "employee";
      }
    }

    const performanceMasters = await PerformanceMaster.findAll({
      where: query,
    });

    return res.status(200).json({
      status: 200,
      data: performanceMasters,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getPerformanceMaster = async (req, res) => {
  try {
    const performanceMasterId = req.params.id;
    const performanceMaster = await PerformanceMaster.findOne({
      where: {
        performanceMasterId: performanceMasterId,
      },
    });

    if (performanceMaster === null) {
      return res.status(404).send({
        status: 404,
        error: "PerformanceMaster not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: performanceMaster,
      });
    }
  } catch (error) {
    console.error("Error get performanceMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createPerformanceMaster = async (req, res) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req.user.userId;
    data.companyId = req?.user?.companyId;

    const performanceMaster = await PerformanceMaster.findOne({
      where: {
        kra: data?.kra,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (performanceMaster) {
      return res.status(409).json({ error: "Performance already exists" });
    }
    const newPerformanceMaster = await PerformanceMaster.create(data);
    return res.status(200).send({ status: 200, data: newPerformanceMaster });
  } catch (error) {
    console.error("Error creating performanceMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updatePerformanceMaster = async (req, res) => {
  try {
    const performanceMasterId = req.params.id;

    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    const checkAlreadyExists = await PerformanceMaster.findOne({
      where: {
        performanceMasterId: { [Op.ne]: performanceMasterId },
        kra: data?.kra,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Performance already exists" });
    }

    let performanceMaster = await PerformanceMaster.findByPk(performanceMasterId);

    if (performanceMaster === null) {
      return res.status(404).send({
        status: 404,
        error: "PerformanceMaster not found",
      });
    } else {
      data.updatedBy = req?.user?.userId;

      const updated = await PerformanceMaster.update(data, {
        where: { performanceMasterId: performanceMasterId },
      }).then(() => {
        return PerformanceMaster.findByPk(performanceMasterId);
      });

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update performanceMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updatePerformanceMasterStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "PerformanceMaster Status is required/invalid" });
    }

    let performanceMasterIds = req.body.performanceMasterIds;
    const updatedData = await PerformanceMaster.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          performanceMasterId: performanceMasterIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update performanceMaster status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
