const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { Tds, Percentage } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getTDSWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "tdsId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const tdsDetails = await Tds.findAndCountAll({
      where: {},
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Percentage,
          as: "percentageDetail",
          attributes: ["percentage"],
        },
      ],
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...tdsDetails?.rows],
      count: tdsDetails?.count,
    });
  } catch (error) {
    console.error("Error get tdsDetails:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllTds = async (req, res) => {
  try {
    const tdsDetails = await Tds.findAll({
      where: { status: true },
      include: [
        {
          model: Percentage,
          as: "percentageDetail",
          attributes: ["percentage"],
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: tdsDetails,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTds = async (req, res) => {
  try {
    const tdsId = req.params.id;
    const tds = await Tds.findOne({
      where: {
        tdsId: tdsId,
      },
    });

    if (tds === null) {
      return res.status(404).send({
        status: 404,
        error: "Tds not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: tds,
      });
    }
  } catch (error) {
    console.error("Error get tds:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createTds = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.tdsSection)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req.user.userId;

    const tdsFound = await Tds.findOne({
      where: {
        tdsSection: data?.tdsSection,
        status: true,
      },
    });

    if (tdsFound) {
      return res.status(409).json({ error: "Tds already exists" });
    }

    const newTds = await Tds.create(data);
    return res.status(200).send({ status: 200, data: newTds });
  } catch (error) {
    console.error("Error creating tds:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateTds = async (req, res) => {
  try {
    const tdsId = req.params.id;

    let data = req.body;

    if (!(data && data.tdsSection)) {
      return res.status(400).send({ error: "All input is required" });
    }

    let tds = await Tds.findByPk(tdsId);

    if (tds === null) {
      return res.status(404).send({
        status: 404,
        error: "Tds not found",
      });
    } else {
      data.updatedBy = req?.user?.userId;

      const checkAlreadyExists = await Tds.findOne({
        where: {
          tdsId: { [Op.ne]: tdsId },
          tdsSection: data?.tdsSection,
          status: true,
        },
      });

      if (checkAlreadyExists) {
        return res.status(409).json({ error: "Tds already exists" });
      }

      const updated = await Tds.update(data, {
        where: { tdsId: tdsId },
      }).then(() => {
        return Tds.findByPk(tdsId);
      });

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update tds:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateTdsStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Tds Status is required/invalid" });
    }

    let tdsIds = req.body.tdsIds;
    const updatedData = await Tds.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          tdsId: tdsIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update tds status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
