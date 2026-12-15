const { Op } = require("sequelize");
const { paginate } = require("../../../common/pagination");

const { Topic, User } = require("../../../config/database");
const { addErrorHandling } = require("../../../common/errorHandling");

module.exports.createTopic = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.length)) {
      return res.status(400).send({ error: "Enter required input" });
    }

    for (const val of data) {
      const createObj = {
        name: val,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
      };

      const response = await Topic.findOne({
        where: {
          name: val,
        },
      });

      if (response) {
        return res.status(409).json({ error: val + " Topic already exists" });
      }
      const newResponse = await Topic.create(createObj);
    }
    return res.status(200).json({ status: 200 });

    // return res.status(200).json({ status: 200, data: newResponse });
  } catch (error) {
    console.error("Error creating topic:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTopicsWithPagination = async (req, res) => {
  try {
    const page = req.body.page;
    const pageSize = req.body.pageSize;
    const sort = req?.body?.sortedColumn || "topicId";
    const sortOrder = req?.body?.sortOrder || "DESC";
    const search = req?.body?.search;

    let query = {};

    if (search) {
      query[Op.or] = [
        { name: { [Op.like]: "%" + search + "%" } },
        { topicId: { [Op.like]: "%" + search + "%" } },
      ];
    }
    const topics = await Topic.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...topics?.rows],
      count: topics?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllTopics = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "topicId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const allTopics = await Topic.findAll({
      where: {
        status: true,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allTopics });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getTopic = async (req, res) => {
  const topicId = req.body.id;
  try {
    if (!topicId) {
      return res.status(400).send({ error: "Topic Id Not Found" });
    }
    const topic = await Topic.findOne({
      where: {
        topicId: topicId,
      },
    });
    return res.status(200).json({ status: 200, data: topic });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateTopic = async (req, res) => {
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const topicId = data.topicId;

    const topic = await Topic.findByPk(topicId);
    if (!topic) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await Topic.findOne({
      where: {
        topicId: { [Op.ne]: topicId },
        name: data?.name,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Topic already exists" });
    }

    const updatedTopic = await Topic.update(data, {
      where: {
        topicId: topicId,
      },
    }).then(() => {
      return Topic.findByPk(topicId);
    });
    return res.status(200).json({ status: 200, data: updatedTopic });
  } catch (error) {
    console.error("Error update topic:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateTopicStatus = async (req, res) => {
  const status = req?.body?.status?.toString();
  try {
    if (!status || !["true", "false"].includes(status)) {
      return res
        .status(400)
        .send({ error: "Topic Status is required/invalid" });
    }

    let topicIds = req.body.topicIds;
    const updatedData = await Topic.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          topicId: topicIds,
        },
      }
    );
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update topic status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
