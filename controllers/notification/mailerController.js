const { Op } = require("sequelize");
const moment = require("moment");

const { paginate } = require("../../common/pagination");
const { Mailer, User, MailerDetail, Company } = require("../../config/database");
const { getIpAddress } = require("../../common/getIpV4Address");
const { addErrorHandling } = require("../../common/errorHandling");
const { sendMail } = require("../../common/sendMail");

module.exports.getMailers = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "mailerId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const authUser = req?.user;

    let order = [sort, sortOrder];
    const companyId = req?.query?.companyId;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    if (sort === "createdBy") {
      order = [{ model: User, as: "createdByUser" }, "firstName", sortOrder];
    }
    if (sort === "updatedBy") {
      order = [{ model: User, as: "updatedByUser" }, "firstName", sortOrder];
    }

    let query = {
      status: true,
    };

    const search = req?.query?.search;

    if (search) {
      query[Op.or] = [
        { mailerId: { [Op.like]: "%" + search + "%" } },
        { subject: { [Op.like]: "%" + search + "%" } },
        { cc: { [Op.like]: "%" + search + "%" } },
        { bcc: { [Op.like]: "%" + search + "%" } },
        { ipAddress: { [Op.like]: "%" + search + "%" } },
      ];
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }
    let mailerDetailInclude = {
      model: MailerDetail,
      as: "mailerDetails",
      attributes: ["mailerId", "companyId"],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email", "userId"],
        },
        {
          model: Company,
          as: "company",
          attributes: ["name", "companyId"],
        },
      ],
    };

    if (!authUser?.isSuperAdmin) {
      mailerDetailInclude = {
        model: MailerDetail,
        as: "mailerDetails",
        attributes: ["mailerId", "companyId"],
        where: { companyId: authUser?.companyId },
        include: [
          {
            model: User,
            as: "userDetail",
            attributes: ["firstName", "lastName", "email", "userId"],
          },
          {
            model: Company,
            as: "company",
            attributes: ["name", "companyId"],
          },
        ],
      };
    } else if (companyId) {
      mailerDetailInclude = {
        model: MailerDetail,
        as: "mailerDetails",
        attributes: ["mailerId", "companyId"],
        where: { companyId: companyId },
        include: [
          {
            model: User,
            as: "userDetail",
            attributes: ["firstName", "lastName", "email", "userId"],
          },
          {
            model: Company,
            as: "company",
            attributes: ["name", "companyId"],
          },
        ],
      };
    }
    if (authUser?.isSuperAdmin) {
      query["companyId"] = authUser?.companyId;
    }

    const mailers = await Mailer.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        mailerDetailInclude,
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...mailers?.rows],
      count: mailers?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getMailerDetails = async (req, res) => {
  const mailerId = req.params.id;
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "mailerDetailId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const authUser = req?.user;
    const search = req?.query?.search;

    let order = [sort, sortOrder];
    const companyId = req?.query?.companyId;

    let query = {
      status: true,
      mailerId: mailerId,
    };

    if (search) {
      query[Op.or] = [
        { "$company.name$": { [Op.like]: `%${search}%` } },
        { "$userDetail.firstName$": { [Op.like]: "%" + search + "%" } },
        { "$userDetail.lastName$": { [Op.like]: "%" + search + "%" } },
        { "$userDetail.email$": { [Op.like]: "%" + search + "%" } },
      ];
    }
    if (!authUser?.isSuperAdmin) {
      query["companyId"] = authUser.companyId;
    } else if (companyId) {
      query["companyId"] = companyId;
    }

    const mailerDetails = await MailerDetail.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email", "userId"],
        },
        {
          model: Company,
          as: "company",
          attributes: ["name", "companyId"],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...mailerDetails?.rows],
      count: mailerDetails?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.createMailer = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const ipv4Address = getIpAddress(req);
    data.ipAddress = ipv4Address;

    const newData = await Mailer.create(data);

    if (newData) {
      if (data?.isSendToUs) {
        const users = await User.findAll({
          where: {
            companyId: req?.user?.companyId,
            [Op.or]: [{ userId: req?.user?.userId }, { isAdmin: true }],
            status: true,
          },
        });

        await this.sendMailerMail(newData?.mailerId, users, req?.user?.companyId, req);
      }

      if (data?.companies?.length) {
        for (const company of data?.companies) {
          if (data?.isSendToAdmin) {
            const users = await User.findAll({
              where: {
                companyId: company,
                isAdmin: true,
                status: true,
              },
            });
            await this.sendMailerMail(newData?.mailerId, users, company, req);
          }
        }
      }
      if (data?.users?.length) {
        if (data.isSendToAll) {
          const users = await User.findAll({
            where: { userId: data.users, status: true },
          });
          await this.sendMailerMailToAll(newData?.mailerId, users, req);
        }
      }
    }

    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating mailer:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.sendMailerMail = async (mailerId, users, companyId, req) => {
  const data = req?.body;
  try {
    for (const usr of users) {
      // console.log("usr : ", usr?.dataValues);
      const response = await sendMail(req?.user?.companyId, usr.email, data.subject, data.body, data.cc, data.bcc);
      const detailData = {
        companyId: companyId,
        userId: usr.userId,
        mailerId: mailerId,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
      };
      // console.log("detailData : ", detailData);
      const newDetailData = await MailerDetail.create(detailData);
    }
  } catch (error) {
    console.error("Error in send mail in mailer:", error);
  }
};

module.exports.sendMailerMailToAll = async (mailerId, users, req) => {
  const data = req?.body;
  try {
    let allDetailData = [];
    for (const usr of users) {
      // console.log("usr : ", usr?.dataValues);
      const response = await sendMail(req?.user?.companyId, usr.email, data.subject, data.body, data.cc, data.bcc);
      const detailData = {
        companyId: usr.companyId,
        userId: usr.userId,
        mailerId: mailerId,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
      };
      allDetailData.push(detailData);
    }
    const newDetailData = await MailerDetail.bulkCreate(allDetailData);
  } catch (error) {
    console.error("Error in send mail in mailer:", error);
  }
};
