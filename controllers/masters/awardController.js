const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { AwardMaster } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createAward = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }

    if (req?.files?.icon?.length) {
      data.icon = req.files.icon[0].location;
    }

    const award = await AwardMaster.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (award) {
      return res.status(409).json({ error: "Award already exists" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const newAward = await AwardMaster.create(data);
    return res.status(200).json({ status: 200, data: newAward });
  } catch (error) {
    console.error("Error creating award:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllAwards = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "awardId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const awards = await AwardMaster.findAll({
      where: {
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: awards });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAwards = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "awardId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const awards = await AwardMaster.findAndCountAll({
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
      data: awards?.rows,
      count: awards?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAward = async (req, res) => {
  const awardId = req.params.id;
  try {
    if (!awardId) {
      return res.status(400).send({ error: "Award Id Not Found" });
    }
    const award = await AwardMaster.findOne({
      where: {
        awardId: awardId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: award });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateAward = async (req, res) => {
  const awardId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const award = await AwardMaster.findByPk(awardId);
    if (!award) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const checkAlreadyExists = await AwardMaster.findOne({
      where: {
        awardId: { [Op.ne]: awardId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Award already exists" });
    }

    if (req?.files?.icon?.length) {
      data.icon = req.files.icon[0].location;
    }
    data.updatedBy = req?.user?.userId;
    const updatedAward = await AwardMaster.update(data, {
      where: {
        awardId: awardId,
      },
    }).then(() => {
      return AwardMaster.findByPk(awardId);
    });
    return res.status(200).json({ status: 200, data: updatedAward });
  } catch (error) {
    console.error("Error update award:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateAwardStatus = async (req, res) => {
  const awardId = req.params.id;
  const status = req.params.status;
  try {
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Award Status is required/invalid" });
    }

    let awardIds = req.body.awardIds;
    const updatedAward = await AwardMaster.update(
      { isActive: status, updatedBy: req?.user?.userId },
      {
        where: {
          awardId: awardIds,
        },
      }
    ).then(() => {
      return AwardMaster.findByPk(awardId);
    });
    return res.status(200).json({ status: 200, data: updatedAward });
  } catch (error) {
    console.error("Error update award status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteAward = async (req, res) => {
  const awardId = req.params.id;
  const data = req.body;
  try {
    const award = await AwardMaster.findByPk(awardId);
    if (!award) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const updatedAward = await AwardMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          awardId: awardId,
        },
      }
    ).then(() => {
      return AwardMaster.findByPk(awardId);
    });
    return res.status(200).json({ status: 200, data: updatedAward });
  } catch (error) {
    console.error("Error delete award:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
