const { Op } = require("sequelize");
const { paginate } = require("../../../common/pagination");
const { addErrorHandling } = require("../../../common/errorHandling");
const {
  ChatbotTicket,
  User,
  Company,
  ChatBotMessage,
} = require("../../../config/database");
const moment = require("moment");
//Create Ticket
module.exports.createTicket = async (req, res) => {
  try {
    const getLastTicket = await ChatbotTicket.findOne({
      order: [["iTicketId", "DESC"]],
    });

    let iTicketUniqueId = 11111111;
    if (getLastTicket) {
      iTicketUniqueId = Number(getLastTicket.iTicketUniqueId) + 1;
    }

    const newTicket = await ChatbotTicket.create({
      iTicketUniqueId,
      iUserId: req.user.userId,
      iCompanyId: req.user.companyId,
      createdBy: req.user.userId,
    });
    if (req?.body?.chatbotMessage) {
      let createChatbotMessage = {
        iTicketId: newTicket?.iTicketId,
        companyId: req.user.companyId,
        contentType: "text",
        uniqueId: req?.body?.uniqueId,
        message: req?.body?.chatbotMessage,
        isSystemGenerateMessage: true,
        senderId: req.user.userId,
        createdBy: req.user.userId,
        updatedBy: req.user.userId,
      };
      await ChatBotMessage.create(createChatbotMessage);
    }
    return res.status(200).json({ status: 200, data: newTicket });
  } catch (error) {
    console.error("Error creating chatbot:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//Get All Ticket
module.exports.getAllTicket = async (req, res) => {
  try {
    const authUser = req?.user;
    const page = req.body.page || 1;
    const pageSize = req.body.pageSize || 10;
    const sort = req?.body?.sortedColumn || "iTicketId";
    const sortOrder = req?.body?.sortOrder || "DESC";

    const iCompanyId = req.body.companyId;
    const iUserId = req.body.iUserId;

    const fromDate = req?.body?.fromDate;
    const toDate = req?.body?.toDate;

    let order = [sort, sortOrder];

    let query = {
      status: true,
    };

    if (!authUser?.isSuperAdmin) {
      if (authUser?.userType !== "crmManageUser") {
        query["iAssignId"] = authUser.userId;
      }
    }

    if (iCompanyId) {
      query["iCompanyId"] = iCompanyId;
    }

    if (iUserId) {
      query["iUserId"] = iUserId;
    }

    // if (fromDate && toDate) {
    //   query["createdAt"] = {
    //     [Op.gte]: fromDate, // Greater than or equal to selected date
    //     [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
    //   };
    // }

    const tickets = await ChatbotTicket.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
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
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...tickets?.rows],
      count: tickets?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//Get Ticket by login
module.exports.getTicket = async (req, res) => {
  try {
    const userId = req.user.userId;

    const tickets = await ChatbotTicket.findAll({
      where: {
        iUserId: userId,
        status: true,
      },
      include: [
        {
          model: User,
          as: "assignUser",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [["iTicketId", "DESC"]],
    });

    return res.status(200).json({
      status: 200,
      data: tickets,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//Assign User In Ticket
module.exports.assignTicket = async (req, res) => {
  const data = req.body;

  try {
    if (!(data && data?.iTicketId && data?.iAssignId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const iTicketId = data?.iTicketId;

    const chatbotTicket = await ChatbotTicket.findByPk(iTicketId);
    if (!chatbotTicket) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedData = await ChatbotTicket.update(data, {
      where: {
        iTicketId: iTicketId,
      },
    }).then(() => {
      return ChatbotTicket.findByPk(iTicketId);
    });

    await ChatBotMessage.update(
      { receiverId: data?.iAssignId },
      {
        where: {
          iTicketId: iTicketId,
          isSystemGenerateMessage: false,
          receiverId: null,
        },
      }
    );
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update chatbot ticket:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//Update Ticket Status
module.exports.updateTicketStatus = async (req, res) => {
  const data = req.body;

  try {
    if (!(data && data?.iTicketId && data?.vTicketStatus)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const iTicketId = data?.iTicketId;

    const chatbotTicket = await ChatbotTicket.findByPk(iTicketId);
    if (!chatbotTicket) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;
    if (data?.vTicketStatus === "Resolved") {
      data.resolvedDate = new Date();
    }
    const updatedData = await ChatbotTicket.update(data, {
      where: {
        iTicketId: iTicketId,
      },
    }).then(() => {
      return ChatbotTicket.findByPk(iTicketId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update chatbot ticket:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//Get Chatbot Assitance List
module.exports.getChatBotAssistance = async (req, res) => {
  try {
    const getAllAssistanceList = await User.findAll({
      where: {
        status: true,
        isChatbotAssistance: true,
      },
      attributes: [
        "userId",
        "firstName",
        "lastName",
        "email",
        "profileImage",
        "mobileNo",
      ],
    });

    return res.status(200).json({
      status: 200,
      data: getAllAssistanceList,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
