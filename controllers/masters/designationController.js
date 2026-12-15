const { Op } = require("sequelize");
const { DesignationLabel, DesignationMaster } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getDesignationsWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "designationId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    const designations = await DesignationMaster.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: DesignationLabel,
          as: "designationLabel",
          attributes: ["name"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...designations?.rows],
      count: designations?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllDesignation = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "designationId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const allDesignation = await DesignationMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: DesignationLabel,
          as: "designationLabel",
          attributes: ["name"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allDesignation });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getDesignation = async (req, res) => {
  const designationId = req.params.id;
  try {
    if (!designationId) {
      return res.status(400).send({ error: "Designation Id Not Found" });
    }
    const designation = await DesignationMaster.findOne({
      where: {
        designationId: designationId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: designation });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createDesignation = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name && data?.designationLabelId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const designation = await DesignationMaster.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (designation) {
      return res.status(409).json({ error: "Designation already exists" });
    }

    const newDesignation = await DesignationMaster.create(data);
    return res.status(200).json({ status: 200, data: newDesignation });
  } catch (error) {
    console.error("Error creating designation:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateDesignation = async (req, res) => {
  const designationId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name && data?.designationLabelId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const designation = await DesignationMaster.findByPk(designationId);
    if (!designation) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.updatedBy = req?.user?.userId;
    const checkAlreadyExists = await DesignationMaster.findOne({
      where: {
        designationId: { [Op.ne]: designationId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Designation already exists" });
    }

    const updatedDesignation = await DesignationMaster.update(data, {
      where: {
        designationId: designationId,
      },
    }).then(() => {
      return DesignationMaster.findByPk(designationId);
    });
    return res.status(200).json({ status: 200, data: updatedDesignation });
  } catch (error) {
    console.error("Error update designation:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteDesignation = async (req, res) => {
  const designationId = req.params.id;
  try {
    const designation = await DesignationMaster.findByPk(designationId);
    if (!designation) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedDesignation = await DesignationMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          designationId: designationId,
        },
      }
    ).then(() => {
      return DesignationMaster.findByPk(designationId);
    });
    return res.status(200).json({ status: 200, data: updatedDesignation });
  } catch (error) {
    console.error("Error delete designation:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
