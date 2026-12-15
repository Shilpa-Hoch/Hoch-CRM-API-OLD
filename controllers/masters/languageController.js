const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { LanguageMaster } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createLanguage = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const checkAlreadyExists = await LanguageMaster.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Technology already exists" });
    }

    const newLanguage = await LanguageMaster.create(data);
    return res.status(200).json({ status: 200, data: newLanguage });
  } catch (error) {
    console.error("Error creating language:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllLanguages = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "languageId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const languages = await LanguageMaster.findAll({
      where: {
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: languages });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getLanguages = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "languageId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const languages = await LanguageMaster.findAndCountAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: languages?.rows,
      count: languages?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getLanguage = async (req, res) => {
  const languageId = req.params.id;
  try {
    if (!languageId) {
      return res.status(400).send({ error: "Language Id Not Found" });
    }
    const language = await LanguageMaster.findOne({
      where: {
        languageId: languageId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: language });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateLanguage = async (req, res) => {
  const languageId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const language = await LanguageMaster.findByPk(languageId);
    if (!language) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const checkAlreadyExists = await LanguageMaster.findOne({
      where: {
        languageId: { [Op.ne]: languageId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Technology already exists" });
    }

    data.updatedBy = req?.user?.userId;
    const updatedLanguage = await LanguageMaster.update(data, {
      where: {
        languageId: languageId,
      },
    }).then(() => {
      return LanguageMaster.findByPk(languageId);
    });
    return res.status(200).json({ status: 200, data: updatedLanguage });
  } catch (error) {
    console.error("Error update language:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateLanguageStatus = async (req, res) => {
  const languageId = req.params.id;
  const status = req.params.status;
  try {
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Language Status is required/invalid" });
    }

    let languageIds = req.body.languageIds;
    const updatedLanguage = await LanguageMaster.update(
      { isActive: status, updatedBy: req?.user?.userId },
      {
        where: {
          languageId: languageIds,
        },
      }
    ).then(() => {
      return LanguageMaster.findByPk(languageId);
    });
    return res.status(200).json({ status: 200, data: updatedLanguage });
  } catch (error) {
    console.error("Error update language status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteLanguage = async (req, res) => {
  const languageId = req.params.id;
  const data = req.body;
  try {
    const language = await LanguageMaster.findByPk(languageId);
    if (!language) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const updatedLanguage = await LanguageMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          languageId: languageId,
        },
      }
    ).then(() => {
      return LanguageMaster.findByPk(languageId);
    });
    return res.status(200).json({ status: 200, data: updatedLanguage });
  } catch (error) {
    console.error("Error delete language:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
