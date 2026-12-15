const { addErrorHandling } = require("../../common/errorHandling");
const { FormAccess } = require("../../config/database");

module.exports.createFormAccess = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.userId && data.roleId)) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const newFormAccess = await FormAccess.create(data);
    return res.status(200).json({ status: 200, data: newFormAccess });
  } catch (error) {
    console.error("Error creating form access:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateFormAccess = async (req, res) => {
  const userId = req.params.userId;
  const data = req.body;
  try {
    if (!data?.length) {
      return res.status(400).send({ error: "Enter required data" });
    }
    for (const permission of data) {
      if (permission?.id && permission?.id !== "") {
        const formAccess = await FormAccess.findByPk(permission?.id);
        if (formAccess) {
          permission.updatedBy = req?.user?.userId;
          const updateFormAccess = await FormAccess.update(permission, {
            where: {
              id: permission?.id,
            },
          });
        }
      } else {
        permission.createdBy = permission.updatedBy = req?.user?.userId;
        permission.companyId = req?.user?.companyId;
        const newFormAccess = await FormAccess.create(permission);
      }
    }
    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error update form access:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
