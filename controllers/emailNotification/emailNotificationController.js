const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { EmailNotification, User, SampleTemplate } = require("../../config/database");
const { getIpAddress } = require("../../common/getIpV4Address");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getEmailnotifications = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "id";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const isCrmManageNotification = req?.query?.isCrmManageNotification;

    let order = [sort, sortOrder];
    if (sort === "createdBy") {
      order = [{ model: User, as: "createdByUser" }, "firstName", sortOrder];
    }
    if (sort === "updatedBy") {
      order = [{ model: User, as: "updatedByUser" }, "firstName", sortOrder];
    }
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    const search = req?.query?.search;

    if (search) {
      query[Op.or] = [
        { emailNotificationId: { [Op.like]: "%" + search + "%" } },
        { name: { [Op.like]: "%" + search + "%" } },
        { subject: { [Op.like]: "%" + search + "%" } },
        { fromName: { [Op.like]: "%" + search + "%" } },
        { fromEmail: { [Op.like]: "%" + search + "%" } },
        { cc: { [Op.like]: "%" + search + "%" } },
        { bcc: { [Op.like]: "%" + search + "%" } },
        { ipAddress: { [Op.like]: "%" + search + "%" } },
      ];
    }

    if (isCrmManageNotification?.toString() === "true") {
      query["isCrmManageNotification"] = true;
    }

    if (isCrmManageNotification?.toString() === "false") {
      query["isCrmManageNotification"] = false;
    }

    const notifications = await EmailNotification.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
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
      data: [...notifications?.rows],
      count: notifications?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmailnotificationsForSetting = async (req, res) => {
  try {
    const search = req?.body?.search;
    const isCrmManageNotification = req?.body?.isCrmManageNotification;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (isCrmManageNotification?.toString() === "true") {
      query["isCrmManageNotification"] = true;
    }

    if (isCrmManageNotification?.toString() === "false") {
      query["isCrmManageNotification"] = false;
    }

    if (search) {
      query[Op.or] = [{ emailNotificationId: { [Op.like]: "%" + search + "%" } }];
    }

    const notifications = await EmailNotification.findAll({
      where: query,
      include: [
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
    });

    return res.status(200).json({
      status: 200,
      data: notifications,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmailNotification = async (req, res) => {
  const id = req.params.id;
  try {
    if (!id) {
      return res.status(400).send({ error: "emailNotification Id Not Found" });
    }
    const emailNotification = await EmailNotification.findOne({
      where: {
        id: id,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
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
    });
    return res.status(200).json({ status: 200, data: emailNotification });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmailNotificationFromEmailNotificationId = async (req, res) => {
  const emailNotificationId = req.params.emailNotificationId;
  try {
    if (!emailNotificationId) {
      return res.status(400).send({ error: "emailNotification Id Not Found" });
    }
    const emailNotification = await EmailNotification.findOne({
      where: {
        emailNotificationId: emailNotificationId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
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
    });
    if (!emailNotification) {
      let sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: emailNotificationId,
          status: true,
        },
      });
      if (sampleData) {
        let data = JSON.parse(JSON.stringify(sampleData));
        delete data.id;

        data.createdBy = data.updatedBy = req?.user?.userId;
        data.companyId = req?.user?.companyId;

        const ipv4Address = getIpAddress(req);
        data.ipAddress = ipv4Address;

        const newTemplate = await EmailNotification.create(data);
        return res.status(200).json({ status: 200, data: newTemplate });
      } else {
        return res.status(404).json({ status: 404, error: "No Email template found!" });
      }
    }
    return res.status(200).json({ status: 200, data: emailNotification });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createEmailNotification = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const ipv4Address = getIpAddress(req);
    data.ipAddress = ipv4Address;

    const checkAlreadyExists = await EmailNotification.findOne({
      where: {
        emailNotificationId: data?.emailNotificationId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Email Notification Id already exists" });
    }

    const newTemplate = await EmailNotification.create(data);
    return res.status(200).json({ status: 200, data: newTemplate });
  } catch (error) {
    console.error("Error creating email template:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmailNotification = async (req, res) => {
  const id = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    const emailNotification = await EmailNotification.findByPk(id);
    if (!emailNotification) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const ipv4Address = getIpAddress(req);
    data.ipAddress = ipv4Address;

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await EmailNotification.findOne({
      where: {
        id: { [Op.ne]: id },
        emailNotificationId: data?.emailNotificationId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Email Notification Id already exists" });
    }

    const updatedEmailNotification = await EmailNotification.update(data, {
      where: {
        id: id,
      },
    }).then(() => {
      return EmailNotification.findByPk(id, {
        include: [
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
      });
    });
    return res.status(200).json({ status: 200, data: updatedEmailNotification });
  } catch (error) {
    console.error("Error update emailNotification:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmailNotificationStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({ error: "Email Notification Status is required/invalid" });
    }

    let employeeNotificationIds = req.body.employeeNotificationIds;
    const updatedEmailNotification = await EmailNotification.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          id: employeeNotificationIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedEmailNotification });
  } catch (error) {
    console.error("Error update emailNotification status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmailNotificationSendStatus = async (req, res) => {
  try {
    const isSend = req.params.isSend;
    if (!isSend || !["true", "false"].includes(isSend)) {
      return res.status(400).send({ error: "Email Notification Status is required/invalid" });
    }

    let emailNotificationIds = req.body.emailNotificationIds;

    const updatedEmailNotification = await EmailNotification.update(
      { isSend: isSend, updatedBy: req?.user?.userId },
      {
        where: {
          id: emailNotificationIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedEmailNotification });
  } catch (error) {
    console.error("Error update emailNotification send status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
