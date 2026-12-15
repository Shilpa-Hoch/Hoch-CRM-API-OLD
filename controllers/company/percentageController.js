const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { Percentage } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getPercentages = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "percentageId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const percentages = await Percentage.findAndCountAll({
      where: {},
      ...paginate({ page, pageSize }),
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...percentages?.rows],
      count: percentages?.count,
    });
  } catch (error) {
    console.error("Error get percentages:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllPercentage = async (req, res) => {
  try {
    const percentages = await Percentage.findAll({
      where: { status: true },
    });

    return res.status(200).json({
      status: 200,
      data: percentages,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getPercentage = async (req, res) => {
  try {
    const percentageId = req.params.id;
    const percentage = await Percentage.findOne({
      where: {
        percentageId: percentageId,
      },
    });

    if (percentage === null) {
      return res.status(404).send({
        status: 404,
        error: "Percentage not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: percentage,
      });
    }
  } catch (error) {
    console.error("Error get percentage:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createPercentage = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.percentage)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req.user.userId;

    const percentageFound = await Percentage.findOne({
      where: {
        percentage: data?.percentage,
        status: true,
      },
    });

    if (percentageFound) {
      return res.status(409).json({ error: "Percentage already exists" });
    }

    const newPercentage = await Percentage.create(data);
    return res.status(200).send({ status: 200, data: newPercentage });
  } catch (error) {
    console.error("Error creating percentage:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updatePercentage = async (req, res) => {
  try {
    const percentageId = req.params.id;

    let data = req.body;

    if (!(data && data.percentage)) {
      return res.status(400).send({ error: "All input is required" });
    }

    let percentage = await Percentage.findByPk(percentageId);

    if (percentage === null) {
      return res.status(404).send({
        status: 404,
        error: "Percentage not found",
      });
    } else {
      data.updatedBy = req?.user?.userId;

      const checkAlreadyExists = await Percentage.findOne({
        where: {
          percentageId: { [Op.ne]: percentageId },
          percentage: data?.percentage,
          status: true,
        },
      });

      if (checkAlreadyExists) {
        return res.status(409).json({ error: "Percentage already exists" });
      }

      const updated = await Percentage.update(data, {
        where: { percentageId: percentageId },
      }).then(() => {
        return Percentage.findByPk(percentageId);
      });

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update percentage:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updatePercentageStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Percentage Status is required/invalid" });
    }

    let percentageIds = req.body.percentageIds;
    const updatedData = await Percentage.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          percentageId: percentageIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update percentage status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
