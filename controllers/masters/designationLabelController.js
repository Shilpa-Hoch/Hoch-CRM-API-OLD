const { Op } = require("sequelize");
const { DesignationLabel, User } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");

module.exports.createDesignationLabel = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const designation = await DesignationLabel.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (designation) {
      return res.status(409).json({ error: "Designation label already exists" });
    }

    const newDesignationLabel = await DesignationLabel.create(data);
    return res.status(200).json({ status: 200, data: newDesignationLabel });
  } catch (error) {
    console.error("Error creating designationLabel:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllDesignationLabel = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "designationLabelId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const allDesignationLabel = await DesignationLabel.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allDesignationLabel });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllDesignationLabelWithPagination = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "designationLabelId";
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sortOrder = req?.query?.sortOrder || "DESC";

    const allDesignationLabel = await DesignationLabel.findAndCountAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, page: page, pageSize: pageSize, data: [...allDesignationLabel?.rows], count: allDesignationLabel?.count });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getDesignationLabel = async (req, res) => {
  const designationLabelId = req.params.id;
  try {
    if (!designationLabelId) {
      return res.status(400).send({ error: "Designation Label Id Not Found" });
    }
    const designationLabel = await DesignationLabel.findOne({
      where: {
        designationLabelId: designationLabelId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: designationLabel });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateDesignationLabel = async (req, res) => {
  const designationLabelId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const designationLabel = await DesignationLabel.findByPk(designationLabelId);
    if (!designationLabel) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await DesignationLabel.findOne({
      where: {
        designationLabelId: { [Op.ne]: designationLabelId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Designation label already exists" });
    }

    const updatedDesignationLabel = await DesignationLabel.update(data, {
      where: {
        designationLabelId: designationLabelId,
      },
    }).then(() => {
      return DesignationLabel.findByPk(designationLabelId);
    });
    return res.status(200).json({ status: 200, data: updatedDesignationLabel });
  } catch (error) {
    console.error("Error update designationLabel:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
