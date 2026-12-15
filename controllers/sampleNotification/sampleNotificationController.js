const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { SampleTemplate, User } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getSampleEmailNotifications = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "id";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];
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
      query[Op.or] = [{ emailNotificationId: { [Op.like]: "%" + search + "%" } }, { name: { [Op.like]: "%" + search + "%" } }, { subject: { [Op.like]: "%" + search + "%" } }];
    }

    const isEmailMasterTemplate = req?.query?.isEmailMasterTemplate;

    if (isEmailMasterTemplate?.toString() === "true") {
      query["isEmailMasterTemplate"] = true;
    }

    if (isEmailMasterTemplate?.toString() === "false") {
      query["isEmailMasterTemplate"] = false;
    }

    const notifications = await SampleTemplate.findAndCountAll({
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

module.exports.getSampleEmailNotification = async (req, res) => {
  const id = req.params.id;
  try {
    if (!id) {
      return res.status(400).send({ error: "sample emailNotification Id Not Found" });
    }
    let query = {
      id: id,
      status: true,
    };

    const emailNotification = await SampleTemplate.findOne({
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
    return res.status(200).json({ status: 200, data: emailNotification });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSampleEmailNotificationFromEmailNotificationId = async (req, res) => {
  const emailNotificationId = req.params.emailNotificationId;
  try {
    if (!emailNotificationId) {
      return res.status(400).send({ error: "emailNotification Id Not Found" });
    }

    let query = {
      emailNotificationId: emailNotificationId,
      status: true,
    };

    const isEmailMasterTemplate = req?.query?.isEmailMasterTemplate;
    const isCrmManageNotification = req?.query?.isCrmManageNotification;

    if (isEmailMasterTemplate?.toString() === "true") {
      query["isEmailMasterTemplate"] = true;
    }

    if (isEmailMasterTemplate?.toString() === "false") {
      query["isEmailMasterTemplate"] = false;
    }

    if (isCrmManageNotification?.toString() === "true") {
      query["isCrmManageNotification"] = true;
    }

    const emailNotification = await SampleTemplate.findOne({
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

    if (!emailNotification) {
      return res.status(400).send({ status: 400, error: "Sample Email Notification Not Found" });
    }
    return res.status(200).json({ status: 200, data: emailNotification });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createSampleEmailNotification = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await SampleTemplate.findOne({
      where: {
        emailNotificationId: data?.emailNotificationId,
        status: true,
        isEmailMasterTemplate: data?.isEmailMasterTemplate,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Email Notification Id already exists" });
    }

    const newTemplate = await SampleTemplate.create(data);
    return res.status(200).json({ status: 200, data: newTemplate });
  } catch (error) {
    console.error("Error creating sample email template:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSampleEmailNotification = async (req, res) => {
  const id = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    const emailNotification = await SampleTemplate.findByPk(id);
    if (!emailNotification) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await SampleTemplate.findOne({
      where: {
        id: { [Op.ne]: id },
        emailNotificationId: data?.emailNotificationId,
        status: true,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Sample Email Notification Id already exists" });
    }

    const updatedSampleEmailNotification = await SampleTemplate.update(data, {
      where: {
        id: id,
      },
    }).then(() => {
      return SampleTemplate.findByPk(id, {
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
    return res.status(200).json({ status: 200, data: updatedSampleEmailNotification });
  } catch (error) {
    console.error("Error update sample emailNotification:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSampleEmailNotificationStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({
        error: "Sample Email Notification Status is required/invalid",
      });
    }

    let sampleEmployeeNotificationIds = req.body.sampleEmployeeNotificationIds;
    const updatedSampleEmailNotification = await SampleTemplate.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          id: sampleEmployeeNotificationIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedSampleEmailNotification });
  } catch (error) {
    console.error("Error update sample emailNotification status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
