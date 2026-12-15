const { Op } = require("sequelize");
const { paginate } = require("../../../common/pagination");

const {
  Topic,
  Response,
  Chatbot,
  ChatbotMapping,
} = require("../../../config/database");
const { addErrorHandling } = require("../../../common/errorHandling");

module.exports.createChatbot = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.topicId)) {
      return res.status(400).send({ error: "Enter required input" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    const chatbot = await Chatbot.findOne({
      where: {
        topicId: data?.topicId,
        status: true,
      },
    });

    if (chatbot) {
      return res.status(409).json({ error: "Chatbot already exists" });
    }

    const newChatbot = await Chatbot.create(data);

    if (data?.mapping?.length) {
      const addData = data?.mapping.map((val) => {
        val.createdBy = val.updatedBy = req?.user?.userId;
        val.chatbotId = newChatbot?.chatbotId;
        return val;
      });
      await ChatbotMapping.bulkCreate(addData);
    }

    return res.status(200).json({ status: 200, data: newChatbot });
  } catch (error) {
    console.error("Error creating chatbot:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getChatbotMappingDetailsWithPagination = async (req, res) => {
  try {
    const page = req.body.page;
    const pageSize = req.body.pageSize;
    const sort = req?.body?.sortedColumn || "chatbotMappingId";
    const sortOrder = req?.body?.sortOrder || "DESC";
    const search = req?.body?.search;

    let query = {};

    if (search) {
      query[Op.or] = [
        { chatbotMappingId: { [Op.like]: "%" + search + "%" } },
        {
          "$chatbotDetail.topicDetail.name$": { [Op.like]: "%" + search + "%" },
        },
        { "$responseDetail.name$": { [Op.like]: `%${search}%` } },
        { "$topicDetail.name$": { [Op.like]: `%${search}%` } },
      ];
    }
    const chatbotMappings = await ChatbotMapping.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Chatbot,
          as: "chatbotDetail",
          attributes: ["chatbotId"],
          include: [
            {
              model: Topic,
              as: "topicDetail",
              attributes: ["topicId", "name"],
            },
          ],
        },
        {
          model: Topic,
          as: "topicDetail",
          attributes: ["topicId", "name", "status"],
        },
        {
          model: Response,
          as: "responseDetail",
          attributes: ["responseId", "name", "status"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...chatbotMappings?.rows],
      count: chatbotMappings?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getChatBotDetail = async (req, res) => {
  try {
    const topicId = req?.body?.topicId;
    if (!topicId) {
      return res.status(400).send({ error: "Topic Id Not Found" });
    }

    let includes = [
      {
        model: ChatbotMapping,
        as: "chatbotMappingDetail",
        attributes: ["topicId", "responseId", "order"],
        required: false,
        include: [
          {
            model: Topic,
            as: "topicDetail",
            attributes: ["topicId", "name"],
          },
          {
            model: Response,
            as: "responseDetail",
            attributes: ["responseId", "name"],
          },
        ],
      },
    ];

    const getChatbotDetail = await Chatbot.findOne({
      where: {
        status: true,
        topicId: topicId,
      },
      include: includes,
      order: [["createdAt", "DESC"]], // Orders Chatbot by createdAt
    });

    // Manually sorting chatbotMappingDetail by order field
    if (getChatbotDetail && getChatbotDetail.chatbotMappingDetail) {
      getChatbotDetail.chatbotMappingDetail.sort((a, b) => a.order - b.order);
    }

    return res.status(200).json({ status: 200, data: getChatbotDetail });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getChatbotMappingDetail = async (req, res) => {
  const chatbotMappingId = req.body.id;
  try {
    if (!chatbotMappingId) {
      return res.status(400).send({ error: "ChatbotMapping Id Not Found" });
    }
    const chatbot = await ChatbotMapping.findOne({
      where: {
        chatbotMappingId: chatbotMappingId,
        status: true,
      },
      include: [
        {
          model: Chatbot,
          as: "chatbotDetail",
          attributes: ["chatbotId"],
          include: [
            {
              model: Topic,
              as: "topicDetail",
              attributes: ["topicId", "name"],
            },
          ],
        },
        {
          model: Topic,
          as: "topicDetail",
          attributes: ["topicId", "name"],
        },
        {
          model: Response,
          as: "responseDetail",
          attributes: ["responseId", "name"],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: chatbot });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateChatbotMapping = async (req, res) => {
  const data = req.body;
  try {
    if (!(data && data?.chatbotMappingId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const chatbotMappingId = data?.chatbotMappingId;

    const chatbot = await ChatbotMapping.findByPk(chatbotMappingId);
    if (!chatbot) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    if (data.topicId) {
      data.responseId = null;
    } else {
      data.topicId = null;
    }

    const updatedData = await ChatbotMapping.update(data, {
      where: {
        chatbotMappingId: chatbotMappingId,
      },
    }).then(() => {
      return ChatbotMapping.findByPk(chatbotMappingId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update chatbot mapping:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
