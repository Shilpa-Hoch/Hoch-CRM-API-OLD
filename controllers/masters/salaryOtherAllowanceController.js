const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { OtherAllowanceMaster } = require("../../config/database");

module.exports.getAllSalaryOtherAllowanceMasters = async (req, res) => {
  try {
    const allSalaryOtherAllowanceMasters = await OtherAllowanceMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: allSalaryOtherAllowanceMasters });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSalaryOtherAllowanceMaster = async (req, res) => {
  const data = req.body;
  try {
    if (data?.salaryOtherAllowanceMasters?.length) {
      for (let detail of data.salaryOtherAllowanceMasters) {
        if (detail?.otherAllowanceMasterId) {
          // Check for duplicates before updating
          const existingRecord = await OtherAllowanceMaster.findOne({
            where: {
              name: detail.name,
              companyId: req?.user?.companyId,
              otherAllowanceMasterId: {
                [Op.ne]: detail.otherAllowanceMasterId,
              },
              status: true, // Only consider active records for duplication
            },
          });

          if (existingRecord) {
            return res.status(409).json({
              status: 409,
              error: `Duplicate entry found.`,
            });
          }

          // Update existing record
          detail.updatedBy = req?.user?.userId;
          await OtherAllowanceMaster.update(detail, {
            where: {
              otherAllowanceMasterId: detail.otherAllowanceMasterId,
            },
          });
        } else {
          // Check for duplicates before creating
          const duplicateRecord = await OtherAllowanceMaster.findOne({
            where: {
              name: detail.name,
              companyId: req?.user?.companyId,
              status: true, // Only consider active records for duplication
            },
          });

          if (duplicateRecord) {
            return res.status(409).json({
              status: 409,
              error: `Duplicate entry found.`,
            });
          }

          // Create new record
          detail.companyId = req?.user?.companyId;
          detail.createdBy = detail.updatedBy = req?.user?.userId;
          await OtherAllowanceMaster.create(detail);
        }
      }
    }

    return res.status(200).json({ status: 200, message: "Records updated successfully." });
  } catch (error) {
    console.error("Error updating salaryOtherAllowanceMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteSalaryOtherAllowanceMaster = async (req, res) => {
  const otherAllowanceMasterId = req.params.id;
  try {
    const salaryOtherAllowanceMaster = await OtherAllowanceMaster.findByPk(otherAllowanceMasterId);
    if (!salaryOtherAllowanceMaster) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedSalaryOtherAllowanceMaster = await OtherAllowanceMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          otherAllowanceMasterId: otherAllowanceMasterId,
        },
      }
    ).then(() => {
      return OtherAllowanceMaster.findByPk(otherAllowanceMasterId);
    });
    return res.status(200).json({ status: 200, data: updatedSalaryOtherAllowanceMaster });
  } catch (error) {
    console.error("Error delete salaryOtherAllowanceMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
