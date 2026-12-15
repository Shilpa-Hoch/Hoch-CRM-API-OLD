const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { CronSetting, CronTime } = require("../../config/database");
const { updateCompanyCron } = require("../../common/cronJobs");

module.exports.getCronsDetails = async (req, res) => {
  try {
    const search = req?.body?.search;
    let isCompanyCron = req?.body?.isCompanyCron;

    if (!isCompanyCron) {
      return res.status(400).send({ status: 400, message: "isCompanyCron is required" });
    }
    const sort = req?.query?.sortedColumn || "cronSettingId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let order = [sort, sortOrder];

    if (isCompanyCron === "true") {
      isCompanyCron = true;
    }

    if (isCompanyCron === "false") {
      isCompanyCron = false;
    }

    let query = {
      status: true,
      isCompanyCron: isCompanyCron,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [{ name: { [Op.like]: "%" + search + "%" } }, { cronSettingId: { [Op.like]: "%" + search + "%" } }];
    }

    const cronSettings = await CronSetting.findAll({
      where: query,
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      data: cronSettings,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCron = async (req, res) => {
  try {
    const cronSettingId = req?.body?.cronSettingId;

    if (!cronSettingId) {
      return res.status(400).send({ status: 400, message: "cronSettingId is required" });
    }

    let query = {
      status: true,
      cronSettingId: cronSettingId,
      companyId: req?.user?.companyId,
    };

    const cronSetting = await CronSetting.findOne({
      where: query,
    });

    const getCronTime = await CronTime.findOne({
      where: {
        status: true,
      },
      attributes: ["cronTimeMinus"],
    });
    return res.status(200).json({
      status: 200,
      data: {
        ...cronSetting?.dataValues,
        offset: getCronTime?.dataValues?.cronTimeMinus,
      },
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCronGlobalTime = async (req, res) => {
  try {
    const getCronTime = await CronTime.findOne({
      where: {
        status: true,
      },
      attributes: ["cronTimeMinus"],
    });
    return res.status(200).json({
      status: 200,
      data: getCronTime,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.createCronDetail = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    const cronSetting = await CronSetting.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (cronSetting) {
      return res.status(409).json({ error: "Cron already exists" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const newData = await CronSetting.create(data);
    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating cron detail", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCronTimeMinusGlobal = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedCronSetting = await CronTime.update(data, {
      where: {
        status: true,
      },
    });

    return res.status(200).json({ status: 200, data: updatedCronSetting });
  } catch (error) {
    console.error("Error update cron Time", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCron = async (req, res) => {
  try {
    const cronSettingId = req.body.cronSettingId;
    let data = req?.body;

    if (!data || !cronSettingId) {
      return res.status(400).send({ error: "Cron setting Id is required" });
    }

    data.updateBy = req?.user?.userId;
    const updatedCronSetting = await CronSetting.update(data, {
      where: {
        cronSettingId: cronSettingId,
      },
    }).then(() => {
      return CronSetting.findByPk(cronSettingId);
    });
    await updateCompanyCron(updatedCronSetting?.companyId, updatedCronSetting?.name);
    return res.status(200).json({ status: 200, data: updatedCronSetting });
  } catch (error) {
    console.error("Error update cronSetting:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCronStatus = async (req, res) => {
  try {
    const activeStatus = req.body.activeStatus;
    if (!activeStatus || !["true", "false"].includes(activeStatus)) {
      return res.status(400).send({ error: "Cron setting Status is required/invalid" });
    }

    let cronSettingIds = req.body.cronSettingIds;

    const updatedCronSetting = await CronSetting.update(
      { activeStatus: activeStatus, updatedBy: req?.user?.userId },
      {
        where: {
          cronSettingId: cronSettingIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedCronSetting });
  } catch (error) {
    console.error("Error update cronSetting status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
