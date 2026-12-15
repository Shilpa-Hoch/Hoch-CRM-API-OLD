const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { FormMaster, User } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createRole = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.formName)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.icon?.length) {
      data.icon = req.files.icon[0].location;
    }
    const checkAlreadyExists = await FormMaster.findOne({
      where: {
        [Op.or]: [{ linkName: data.linkName }, { linkurl: data.linkurl }, { formName: data.formName }],
        status: true,
        // companyId: req?.user?.companyId,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Role is already exists." });
    }

    const newRole = await FormMaster.create(data);
    return res.status(200).json({ status: 200, data: newRole });
  } catch (error) {
    console.error("Error creating role:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getRoles = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "roleId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let search = req?.query?.search;

    let query = {
      status: true,
    };

    if (search) {
      query[Op.or] = [
        { linkName: { [Op.like]: "%" + search + "%" } },
        { order: { [Op.like]: "%" + search + "%" } },
        { formName: { [Op.like]: "%" + search + "%" } },
        { linkurl: { [Op.like]: "%" + search + "%" } },
        { "$masterForm.linkName$": { [Op.like]: `%${search}%` } },
      ];
    }

    const roles = await FormMaster.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),

      include: [
        {
          model: FormMaster,
          as: "masterForm",
          attributes: ["linkName"],
        },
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
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...roles?.rows],
      count: roles?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSubRoles = async (req, res) => {
  const parentId = req?.params?.id;
  try {
    let query = { status: true, parentId: parentId };

    const roles = await FormMaster.findAll({
      where: query,
    });

    return res.status(200).json({ status: 200, data: roles });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getParentRoles = async (req, res) => {
  try {
    const authUser = req?.user;
    let query = {};
    if (authUser?.userType === "crmManageUser" || authUser?.isSuperAdmin?.toString() === "true") {
      query = {
        status: true,
        parentId: -1,
      };
    } else {
      query = {
        status: true,
        parentId: -1,
        roleId: {
          [Op.not]: 54,
        },
      };
    }

    const roles = await FormMaster.findAll({
      where: query,
    });

    return res.status(200).json({ status: 200, data: roles });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getRole = async (req, res) => {
  const roleId = req.params.id;
  try {
    if (!roleId) {
      return res.status(400).send({ error: "Role Id Not Found" });
    }
    const role = await FormMaster.findOne({
      where: {
        roleId: roleId,
        status: true,
      },
    });
    return res.status(200).json({ status: 200, data: role });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateRole = async (req, res) => {
  const roleId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.formName)) {
      return res.status(400).send({ error: "All input is required" });
    }
    if (req?.files?.icon?.length) {
      data.icon = req.files.icon[0].location;
    }

    const role = await FormMaster.findByPk(roleId);
    if (!role) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const checkAlreadyExists = await FormMaster.findOne({
      where: {
        [Op.or]: [{ linkName: data.linkName }, { linkurl: data.linkurl }, { formName: data.formName }],
        status: true,
        roleId: { [Op.ne]: roleId },
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Role is already exists." });
    }

    data.updatedBy = req?.user?.userId;
    const updatedRole = await FormMaster.update(data, {
      where: {
        roleId: roleId,
      },
    }).then(() => {
      return FormMaster.findByPk(roleId);
    });

    if (data?.isDisplayCrmManage) {
      const updatedChildRole = await FormMaster.update(
        { isDisplayCrmManage: data?.isDisplayCrmManage },
        {
          where: {
            parentId: roleId,
          },
        }
      );
    }

    return res.status(200).json({ status: 200, data: updatedRole });
  } catch (error) {
    console.error("Error update role:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteRole = async (req, res) => {
  const roleId = req.params.id;
  try {
    const role = await FormMaster.findByPk(roleId);
    if (!role) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedRole = await FormMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          roleId: roleId,
        },
      }
    ).then(() => {
      return FormMaster.findByPk(roleId);
    });
    return res.status(200).json({ status: 200, data: updatedRole });
  } catch (error) {
    console.error("Error delete role:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
