const { Op } = require("sequelize");
const { PriorityMaster } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createPriority = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const priorityMaster = await PriorityMaster.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (priorityMaster) {
      return res.status(409).json({ error: "Priority already exists" });
    }

    const newPriority = await PriorityMaster.create(data);
    return res.status(200).json({ status: 200, data: newPriority });
  } catch (error) {
    console.error("Error creating priority:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllPriority = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "priorityId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const allPriority = await PriorityMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allPriority });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getProirity = async (req, res) => {
  const priorityId = req.params.id;
  try {
    if (!priorityId) {
      return res.status(400).send({ error: "Priority Id Not Found" });
    }
    const priority = await PriorityMaster.findOne({
      where: {
        priorityId: priorityId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: priority });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updatePriority = async (req, res) => {
  const priorityId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const priority = await PriorityMaster.findByPk(priorityId);
    if (!priority) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await PriorityMaster.findOne({
      where: {
        priorityId: { [Op.ne]: priorityId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Priority already exists" });
    }

    const updatedPririty = await PriorityMaster.update(data, {
      where: {
        priorityId: priorityId,
      },
    }).then(() => {
      return PriorityMaster.findByPk(priorityId);
    });
    return res.status(200).json({ status: 200, data: updatedPririty });
  } catch (error) {
    console.error("Error update priority:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deletePriority = async (req, res) => {
  const priorityId = req.params.id;
  try {
    const priority = await PriorityMaster.findByPk(priorityId);
    if (!priority) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedPririty = await PriorityMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          priorityId: priorityId,
        },
      }
    ).then(() => {
      return PriorityMaster.findByPk(priorityId);
    });
    return res.status(200).json({ status: 200, data: updatedPririty });
  } catch (error) {
    console.error("Error delete priority:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
