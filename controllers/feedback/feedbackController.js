const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { Feedback, Company } = require("../../config/database");
const moment = require("moment");
const { addErrorHandling } = require("../../common/errorHandling");
module.exports.getFeedbackWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "feedbackId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    let query = {};
    const companyId = req?.query?.companyId;
    const authUser = req?.user;

    if (!authUser?.isSuperAdmin) {
      query["companyId"] = authUser?.companyId;
    } else if (companyId) {
      query["companyId"] = companyId;
    }

    const feedbackDetails = await Feedback.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
      ],
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...feedbackDetails?.rows],
      count: feedbackDetails?.count,
    });
  } catch (error) {
    console.error("Error get feedbackDetails:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllFeedback = async (req, res) => {
  try {
    const feedbackDetails = await Feedback.findAll({
      where: { status: true },
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: feedbackDetails,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getFeedback = async (req, res) => {
  const feedbackId = req?.params?.id;
  try {
    const feedbackDetails = await Feedback.findOne({
      where: { status: true, feedbackId: feedbackId },
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: feedbackDetails,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createFeedback = async (req, res) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req.user.userId;
    data.companyId = req?.user?.companyId;

    // Validate if feedback already exists for this company in the current month
    const startOfMonth = moment().startOf("month").format("YYYY-MM-DD");
    const endOfMonth = moment().endOf("month").format("YYYY-MM-DD");

    const existingFeedback = await Feedback.findOne({
      where: {
        companyId: req?.user?.companyId,
        createdAt: {
          [Op.between]: [startOfMonth, endOfMonth],
        },
      },
    });

    if (existingFeedback) {
      return res.status(409).json({
        error: "Feedback already added for this month.",
      });
    }

    const newFeedback = await Feedback.create(data);
    return res.status(200).send({ status: 200, data: newFeedback });
  } catch (error) {
    console.error("Error creating feedback:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateFeedback = async (req, res) => {
  try {
    const feedbackId = req.params.id;

    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    let feedback = await Feedback.findByPk(feedbackId);

    if (feedback === null) {
      return res.status(404).send({
        status: 404,
        error: "Feedback not found",
      });
    } else {
      data.updatedBy = req?.user?.userId;
      data.isUpdate = true;

      const updated = await Feedback.update(data, {
        where: { feedbackId: feedbackId },
      }).then(() => {
        return Feedback.findByPk(feedbackId);
      });

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update feedback:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateFeedbackStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Feedback Status is required/invalid" });
    }

    let feedbackIds = req.body.feedbackIds;
    const updatedData = await Feedback.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          feedbackId: feedbackIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update feedback status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
