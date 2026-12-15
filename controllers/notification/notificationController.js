const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { paginate } = require("../../common/pagination");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");
const { getIo } = require("../../common/soket");
const { User, NotificationMaster, PriorityMaster, sequelize, EmailNotification, SampleTemplate } = require("../../config/database");
const moment = require("moment/moment");

module.exports.getNotifications = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 5;
    const sort = req?.query?.sortedColumn || "id";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const search = req?.query?.search;
    // let order = [sort, sortOrder];
    const order = [
      ["isSeen", "ASC"], // Prioritize unseen notifications (isSeen = false first)
      ["id", "DESC"], // Then sort by id in descending order (latest first)
    ];

    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };
    if (search) {
      query[Op.or] = [
        { id: { [Op.like]: `%${search}%` } },
        { heading: { [Op.like]: `%${search}%` } },
        { type: { [Op.like]: "%" + search + "%" } },
        { "$receiverData.firstName$": { [Op.like]: "%" + search + "%" } },
        { "$receiverData.lastName$": { [Op.like]: "%" + search + "%" } },
      ];
    }
    let attributes = [
      "id",
      "heading",
      "description",
      "type",
      "priorityId",
      "senderId",
      "link",
      "receiverId",
      "createdAt",
      "updatedAt",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      // [
      //   sequelize.literal(`(
      //  SELECT GROUP_CONCAT(DISTINCT JSON_OBJECT(
      //                 'value', n.receiverId,
      //                 'label', CONCAT(u.firstName, ' ', u.lastName)
      //             )
      //             SEPARATOR ', ')  FROM NotificationMasters AS n
      //     join Users as u on n.receiverId = u.userId
      //     WHERE n.description = NotificationMaster.description
      //   )`),
      //   "receiverIds",
      // ],
      // [
      //   sequelize.fn("GROUP_CONCAT", sequelize.col("receiverId")),
      //   "receiverIds",
      // ],
      // [sequelize.fn("GROUP_CONCAT", sequelize.col("id")), "ids"],
      // [
      //   sequelize.literal(`(
      //     SELECT GROUP_CONCAT(DISTINCT receiverId SEPARATOR ',') FROM NotificationMasters AS n
      //     )`),
      //   "receiverIds",
      // ],
      // [
      //   sequelize.literal(`(
      //   SELECT GROUP_CONCAT(DISTINCT id SEPARATOR ',') FROM NotificationMasters AS n
      // )`),
      //   "ids",
      // ],
    ];

    // if (!authUser.isAdmin) {
    query["receiverId"] = authUser.userId;
    attributes = ["id", "heading", "description", "type", "priorityId", "senderId", "link", "receiverId", "isSeen", "createdAt", "updatedAt"];
    // }
    const queryOptions = {
      where: query,
      ...paginate({ page, pageSize }),
      attributes: attributes,
      include: [
        {
          model: User,
          as: "senderData",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "receiverData",
          attributes: ["firstName", "lastName"],
        },
        {
          model: PriorityMaster,
          as: "priorityData",
          attributes: ["priorityId", "name"],
        },
      ],
      order: order,
    };
    // if (authUser.isAdmin) {
    //   queryOptions.group = [
    //     "heading",
    //     "description",
    //     "type",
    //     "priorityId",
    //     "senderId",
    //     "link",
    //     "date",
    //   ];
    // }

    const notifications = await NotificationMaster.findAndCountAll(queryOptions);
    let count = authUser.isAdmin ? notifications?.count?.length : notifications?.count;

    // Update seen status for all notifications at once

    // if (notifications?.rows?.length > 0) {
    //   for (const notification of notifications?.rows) {
    //     const result = await NotificationMaster.update(
    //       { isSeen: true, updatedBy: req?.user?.userId, seenDate: new Date() },
    //       {
    //         where: {
    //           receiverId: req?.user?.userId,
    //           id: notification?.id,
    //           isSeen: false,
    //         },
    //       }
    //     );
    //   }
    // }

    // // Update notification count in real-time
    // await notificationCount(req);

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: notifications?.rows,
      count: count || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getNotificationCount = async (req, res) => {
  try {
    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
      isSeen: false,
    };
    let attributes = [
      "heading",
      "description",
      "type",
      "priorityId",
      "senderId",
      "link",
      "date",
      [sequelize.fn("COUNT", sequelize.col("id")), "count"],
      [
        sequelize.literal(`(
    SELECT GROUP_CONCAT(DISTINCT receiverId SEPARATOR ',') FROM NotificationMasters AS n
    WHERE n.description = NotificationMaster.description
  )`),
        "receiverIds",
      ],
      [
        sequelize.literal(`(
    SELECT GROUP_CONCAT(DISTINCT id SEPARATOR ',') FROM NotificationMasters AS n
    WHERE n.description = NotificationMaster.description
  )`),
        "ids",
      ],
    ];

    // if (!authUser.isAdmin) {
    query["receiverId"] = authUser.userId;
    attributes = ["heading", "description", "type", "priorityId", "senderId", "link", "date"];
    // }
    const queryOptions = {
      where: query,
      attributes: attributes,
    };
    if (authUser.isAdmin) {
      queryOptions.group = ["heading", "description", "type", "priorityId", "senderId", "link", "date"];
    }

    const notifications = await NotificationMaster.findAll(queryOptions);

    return res.status(200).json({
      status: 200,
      data: notifications?.length || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getNotification = async (req, res) => {
  const id = req.params.id;
  try {
    if (!id) {
      return res.status(400).send({ error: "Id Not Found" });
    }
    const notification = await NotificationMaster.findOne({
      where: {
        id: id,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: notification });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
const notificationCount = async (req) => {
  const authUser = req?.user;
  let query = {
    status: true,
    companyId: req?.user?.companyId,
    isSeen: false,
  };
  // if (!authUser.isAdmin) {
  query["receiverId"] = authUser.userId;
  // }

  const count = await NotificationMaster.count({
    where: query,
  });

  const io = getIo();
  io.emit("notificationCount", count);
};
module.exports.createNotification = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.heading && data?.description && data?.receiverId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    data.createdBy = data.senderId = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const companyAdmin = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });
    const receiverIds = data?.receiverId || [];
    if (receiverIds?.length) {
      if (data.senderId !== companyAdmin?.userId) {
        if (receiverIds?.includes(!parseInt(companyAdmin?.userId))) {
          receiverIds.push(companyAdmin?.userId);
        }
      }
      for (const receiver of receiverIds) {
        data.receiverId = receiver;
        data.date = new Date();

        // for mail send

        // if (data?.type !== "holiday") {
        // Email replacements
        const replacements = {
          company_logo: req?.user?.companyDetail?.logoImage,
          company_name: req?.user?.companyDetail?.name,
          date: moment().format("DD/MM/YYYY"),
          notification_title: data?.heading,
          link: data?.link,
          description: data?.description,
        };

        // Send emails to SuperAdmins and CRM users
        await sendEmailNotification(
          "add_notification", // Email template ID for SuperAdmins
          req?.user?.companyId,
          replacements,
          [{ userId: receiver }], // User type conditions
          req
        );
        await this.addNotification(data, req);
      }
    }
    // }
    // if (data?.type === "holiday") {
    //   let sampleData = await EmailTemplate.findOne({
    //     where: {
    //       templateStatus: true,
    //       templateId: "holiday",
    //       companyId: req?.user?.companyId,
    //     },
    //   });

    //   let haveToSend = true;

    //   if (!sampleData) {
    //     // If no company-specific template, fallback to the default template
    //     sampleData = await SampleTemplate.findOne({
    //       where: {
    //         emailNotificationId: "holiday",
    //         isEmailMasterTemplate: true,
    //         status: true,
    //         isActive: true,
    //       },
    //     });

    //     // // Clone and create a company-specific template
    //     // let data = JSON.parse(JSON.stringify(sampleData));
    //     // delete data.id;
    //     // data.createdBy = data.updatedBy = req?.user?.userId;
    //     // data.companyId = req?.user?.companyId;

    //     // const ipv4Address = getIpAddress(req);
    //     // data.ipAddress = ipv4Address;

    //     // sampleData = await EmailTemplate.create(data);
    //     let sendData = {
    //       templateId: sampleData?.emailNotificationId,
    //       name: sampleData?.name,
    //       subject: sampleData?.subject,
    //       body: sampleData?.body,
    //       templateStatus: 1,
    //       status: 1,
    //       createdBy: req?.user?.userId,
    //       updatedBy: req?.user?.userId,
    //       companyId: req?.user?.companyId,
    //     };

    //     sampleData = await EmailTemplate.create(sendData);
    //   } else {
    //     if (!sampleData?.isSend) {
    //       haveToSend = false;
    //     }
    //   }

    //   const replacements = {
    //     description: data?.description,
    //     company_logo: req?.user?.companyDetail?.logoImage,
    //     company_name: req?.user?.companyDetail?.name,
    //     holiday_name: data?.heading,
    //   };

    //   const body = replacePlaceholders(sampleData?.body, replacements);

    //   const receiver = await User.findAll({
    //     where: { userId: receiverIds, companyId: req?.user?.companyId },
    //     attributes: ["userId", "email"],
    //   });

    //   if (haveToSend) {
    //     const receiverEmails = receiver.map((item) =>
    //       sendMail(
    //         req?.user?.companyId,
    //         item?.dataValues?.email,
    //         sampleData?.subject,
    //         body,
    //         sampleData?.cc,
    //         sampleData?.bcc
    //       )
    //     );
    //   }

    //   // const emailTemplate = await EmailTemplate.findOne({
    //   //   where: { templateStatus: true, templateId: "holiday" },
    //   // });
    //   // if (emailTemplate) {
    //   //   const receiver = await User.findAll({
    //   //     where: { userId: receiverIds, companyId: req?.user?.companyId },
    //   //     attributes: ["userId", "email"],
    //   //   });
    //   //   const replacements = {
    //   //     description: data?.description,
    //   //   };
    //   //   const body = replacePlaceholders(emailTemplate?.body, replacements);
    //   //   const receiverEmails = receiver.map((item) =>
    //   //     sendMail(
    //   //       req?.user?.companyId,
    //   //       item?.dataValues?.email,
    //   //       emailTemplate?.subject,
    //   //       body,
    //   //       emailTemplate?.cc,
    //   //       emailTemplate?.bcc
    //   //     )
    //   //   );
    //   // } else {
    //   //   console.error("Email template not found:");
    //   // }
    // }
    return res.status(200).json({ status: 200, data: [] });
  } catch (error) {
    console.error("Error creating notification:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendEmailNotification = async (emailNotificationId, companyId, replacements, userTypeConditions, req) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId,
        status: true,
        isActive: true,
        companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId,
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template
      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      sampleData = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);

      // Find users based on conditions like isSuperAdmin, isAdmin, etc.
      const userDetails = await User.findAll({
        where: {
          companyId, // Ensure the companyId is filtered
          [Op.or]: userTypeConditions, // User conditions (isSuperAdmin, isAdmin, etc.)
        },
        attributes: ["email"],
      });

      // Extract emails and send the email notifications
      const emails = userDetails.map((user) => user.email);
      for (const email of emails) {
        await sendMail(req?.user?.companyId, email, sampleData.subject, body);
      }
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

module.exports.addNotification = async (data, req) => {
  data.createdBy = data.senderId = data.updatedBy = req?.user?.userId;
  data.companyId = data.companyId ? data.companyId : req?.user?.companyId;

  const newNotification = await NotificationMaster.create(data);
  notificationCount(req);
};
module.exports.addCronNotification = async (data) => {
  const newNotification = await NotificationMaster.create(data);
};
module.exports.updateNotification = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.heading && data?.description && data?.receiverId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    delete data.receiverId;
    data.updatedBy = req?.user?.userId;
    data.isSeen = false;
    data.seenDate = null;
    const ids = data?.editIds?.map((id) => parseInt(id));
    const updatedNotifications = await NotificationMaster.update(data, {
      where: {
        id: ids,
      },
    });
    return res.status(200).json({ status: 200, data: updatedNotifications });
  } catch (error) {
    console.error("Error update Notification:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateNotificationIsSeen = async (req, res) => {
  try {
    let data = req.body;
    const notificationId = req?.params?.notificationId;
    if (!(data && data?.receiverId)) {
      return res.status(400).send({ error: "Id not found" });
    }

    const updatedNotifications = await NotificationMaster.update(
      { isSeen: true, updatedBy: req?.user?.userId, seenDate: new Date() },
      {
        where: {
          receiverId: data?.receiverId,
          id: notificationId,
          isSeen: false,
        },
      }
    );
    await notificationCount(req);
    return res.status(200).json({ status: 200, data: updatedNotifications });
  } catch (error) {
    console.error("Error update Notification:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteNotification = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.deleteIds)) {
      return res.status(400).send({ error: "Id not found" });
    }
    const ids = data?.deleteIds?.map((id) => parseInt(id));
    const updatedNotifications = await NotificationMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          id: ids,
        },
      }
    );
    await notificationCount(req);
    return res.status(200).json({ status: 200, data: updatedNotifications });
  } catch (error) {
    console.error("Error update Notification:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
