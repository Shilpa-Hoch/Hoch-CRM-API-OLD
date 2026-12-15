const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { EmailHistory, User } = require("../../config/database");
const moment = require("moment");
const { addErrorHandling } = require("../../common/errorHandling");
const nodemailer = require("nodemailer");
require("dotenv").config();

module.exports.getEmailHistories = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;
    const sort = req?.query?.sortedColumn || "emailHistoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];
    const search = req?.query?.search;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;
    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    if (search) {
      query[Op.or] = [
        { emailHistoryId: { [Op.like]: "%" + search + "%" } },
        { userId: { [Op.like]: "%" + search + "%" } },
        { toEmailId: { [Op.like]: "%" + search + "%" } },
        { fromEmailId: { [Op.like]: "%" + search + "%" } },
        { cc: { [Op.like]: "%" + search + "%" } },
        { bcc: { [Op.like]: "%" + search + "%" } },
        { subject: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
      ];
    }

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    const emailHistories = await EmailHistory.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [order],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
    });
    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: emailHistories?.rows,
      count: emailHistories?.count || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmailHistoriesExport = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "emailHistoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const search = req?.query?.search;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;
    const authUser = req?.user;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [
        { emailHistoryId: { [Op.like]: "%" + search + "%" } },
        { toEmailId: { [Op.like]: "%" + search + "%" } },
        { userId: { [Op.like]: "%" + search + "%" } },
        { fromEmailId: { [Op.like]: "%" + search + "%" } },
        { cc: { [Op.like]: "%" + search + "%" } },
        { bcc: { [Op.like]: "%" + search + "%" } },
        { subject: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
      ];
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    const emailHistories = await EmailHistory.findAll({
      where: query,
      order: [order],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
    });
    return res.status(200).json({
      status: 200,
      data: emailHistories,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.resendMail = async (req, res) => {
  console.log("called");
  try {
    const emailHistoryId = req.params.id;

    // Find the email history record by its ID
    const emailHistory = await EmailHistory.findByPk(emailHistoryId);
    if (!emailHistory) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    // Prepare the email data to resend
    let data = {
      userId: emailHistory?.userId,
      companyId: emailHistory?.companyId,
      toEmailId: emailHistory?.toEmailId,
      fromEmailId: process.env.SEND_MAIL,
      subject: emailHistory?.subject,
      bcc: emailHistory?.bcc,
      cc: emailHistory?.cc,
      body: emailHistory?.body,
    };

    // Check if we have the required email credentials
    if (process.env.SEND_MAIL && process.env.SEND_MAIL_PASSWORD) {
      let mailData = {
        from: process.env.SEND_MAIL,
        to: emailHistory.toEmailId, // Use emailHistory data
        subject: emailHistory.subject,
        bcc: emailHistory.bcc,
        cc: emailHistory.cc,
        html: emailHistory.body, // Use the original email body
      };

      const transporter = nodemailer.createTransport({
        port: process.env.SEND_MAIL_PORT, // true for 465, false for other ports
        host: process.env.SEND_MAIL_HOST,
        auth: {
          user: process.env.SEND_MAIL,
          pass: process.env.SEND_MAIL_PASSWORD,
        },
        secure: true,
      });

      // Resend the email
      transporter.sendMail(mailData, async (error, info) => {
        if (error) {
          // If sending failed, update the sendStatus to 'failed'
          await emailHistory.update({ sendStatus: "failed" });
          return res.status(500).json({ error: "Failed to resend email" });
        }

        // If successful, update the sendStatus to 'success'
        await emailHistory.update({ sendStatus: "success" });
        return res.status(200).json({
          message: "Mail resent successfully",
          messageId: info.messageId,
        });
      });
    } else {
      return res.status(500).json({ error: "Email credentials not found" });
    }
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
