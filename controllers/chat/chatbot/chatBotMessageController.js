const { Op, Sequelize, where } = require("sequelize");
const { paginate } = require("../../../common/pagination");
const {
  User,
  ChatBotMessage,
  Company,
  Topic,
  ChatbotTicket,
} = require("../../../config/database");
const { addErrorHandling } = require("../../../common/errorHandling");

//Create ChatBot Message
module.exports.createChatbotMessage = async (data) => {
  try {
    data.createdBy = data.updatedBy = data?.senderId;

    const newChatMessage = await ChatBotMessage.create(data);

    let message = await ChatBotMessage.findOne({
      where: {
        chatId: newChatMessage?.chatId,
      },
      include: [
        {
          model: User,
          as: "senderDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage"],
        },
        {
          model: User,
          as: "recevierDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage"],
        },
        {
          model: Company,
          as: "company",
          attributes: [
            "logoImage",
            "logoImage2",
            "address",
            "name",
            "email",
            "mobileNo",
          ],
        },
        {
          model: ChatbotTicket,
          as: "ticket_detail",
          attributes: ["iTicketId", "vTicketStatus", "resolvedDate"],
        },
      ],
    });

    return message;
  } catch (error) {
    console.error("Error create chatbot message:", error);
    return { error: "Internal server error" };
  }
};

module.exports.getTicketById = async (data) => {
  try {
    const newChatMessage = await ChatbotTicket.findOne({
      where: { iTicketId: data?.iTicketId },
      include: [
        {
          model: Company,
          as: "companyBy",
          attributes: [
            "logoImage",
            "logoImage2",
            "address",
            "name",
            "email",
            "mobileNo",
          ],
        },
        {
          model: User,
          as: "ticketBy",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "assignUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
      ],
    });

    return newChatMessage;
  } catch (error) {
    console.error("Error create chatbot message:", error);
    return { error: "Internal server error" };
  }
};

//Get Chat Message By Ticket
module.exports.getChatMessagesByTicket = async (req, res) => {
  let iTicketId = req.body.iTicketId;
  try {
    let authUserId = req.user.userId;

    const page = req.body.page;
    const pageSize = req.body.pageSize;
    const search = req?.body?.search;

    let query = {
      status: true,
      iTicketId: iTicketId,
    };

    if (search) {
      query["message"] = { [Op.like]: "%" + search + "%" };
    }

    let includes = [
      {
        model: User,
        as: "senderDetail",
        attributes: ["firstName", "lastName", "profileImage"],
      },
      {
        model: User,
        as: "recevierDetail",
        attributes: ["firstName", "lastName", "profileImage"],
      },
    ];
    let allMessages = await ChatBotMessage.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: includes,
      order: [["createdAt", "DESC"]],
      // logging: true,
    });

    const totalCount = allMessages?.count;

    allMessages = [...allMessages?.rows].sort(
      (a, b) => a.createdAt - b.createdAt
    );

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: allMessages,
      count: totalCount,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res
      .status(500)
      .json({ status: 500, message: "Internal server error", error: error });
  }
};
