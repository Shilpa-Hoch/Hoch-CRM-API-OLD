const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { EmailTemplate, User } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getEmailTemplates = async (req, res) => {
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
      companyId: req?.user?.companyId,
    };

    const search = req?.query?.search;

    if (search) {
      query[Op.or] = [
        { templateId: { [Op.like]: "%" + search + "%" } },
        { name: { [Op.like]: "%" + search + "%" } },
        { subject: { [Op.like]: "%" + search + "%" } },
        { fromName: { [Op.like]: "%" + search + "%" } },
        { cc: { [Op.like]: "%" + search + "%" } },
        { bcc: { [Op.like]: "%" + search + "%" } },
      ];
    }

    const templates = await EmailTemplate.findAndCountAll({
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
      data: [...templates?.rows],
      count: templates?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmailTemplate = async (req, res) => {
  const id = req.params.id;
  try {
    if (!id) {
      return res.status(400).send({ error: "emailTemplate Id Not Found" });
    }
    const emailTemplate = await EmailTemplate.findOne({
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
    return res.status(200).json({ status: 200, data: emailTemplate });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createEmailTemplate = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const checkAlreadyExists = await EmailTemplate.findOne({
      where: {
        templateId: data?.templateId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Template Id already exists" });
    }

    const newTemplate = await EmailTemplate.create(data);
    return res.status(200).json({ status: 200, data: newTemplate });
  } catch (error) {
    console.error("Error creating email template:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmailTemplate = async (req, res) => {
  const id = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    const emailTemplate = await EmailTemplate.findByPk(id);
    if (!emailTemplate) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await EmailTemplate.findOne({
      where: {
        id: { [Op.ne]: id },
        templateId: data?.templateId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Template Id already exists" });
    }

    const updatedEmailTemplate = await EmailTemplate.update(data, {
      where: {
        id: id,
      },
    }).then(() => {
      return EmailTemplate.findByPk(id, {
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
    return res.status(200).json({ status: 200, data: updatedEmailTemplate });
  } catch (error) {
    console.error("Error update emailTemplate:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmailTemplateStatus = async (req, res) => {
  try {
    const templateStatus = req.params.templateStatus;
    if (!templateStatus || !["true", "false"].includes(templateStatus)) {
      return res.status(400).send({ error: "Template Status is required/invalid" });
    }

    let templateIds = req.body.templateIds;
    const updatedEmailTemplate = await EmailTemplate.update(
      { templateStatus: templateStatus, updatedBy: req?.user?.userId },
      {
        where: {
          id: templateIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedEmailTemplate });
  } catch (error) {
    console.error("Error update emailTemplate:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
