const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { SalaryCreditMaster } = require("../../config/database");

module.exports.getAllSalaryCreditMasters = async (req, res) => {
  try {
    const allSalaryCreditMasters = await SalaryCreditMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: allSalaryCreditMasters });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createMultipleCreditMaster = async (req, res) => {
  try {
    let data = req.body.salaryCreditMasters;
    if (!req?.body) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    if (data?.length) {
      data = data?.map((d) => {
        d["createdBy"] = req?.user?.userId;
        d["updatedBy"] = req?.user?.userId;
        d["companyId"] = req?.user?.companyId;
        return d;
      });
      const newSalaryCreditMasters = await SalaryCreditMaster.bulkCreate(data);
      return res.status(200).json({ status: 200, data: newSalaryCreditMasters });
    }

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error creating multiple SalaryCreditMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSalaryCreditMaster = async (req, res) => {
  const data = req.body;
  try {
    if (data?.salaryCreditMasters?.length) {
      for (let detail of data.salaryCreditMasters) {
        // Check for records to delete
        if (data?.recordsToDelete?.length) {
          for (let salaryCreditMasterId of data.recordsToDelete) {
            const removeData = {
              updatedBy: req?.user?.userId,
              status: false,
            };

            await SalaryCreditMaster.update(removeData, {
              where: {
                salaryCreditMasterId: salaryCreditMasterId,
              },
            });
          }
        }

        if (detail?.salaryCreditMasterId) {
          // Check for duplicates
          const existingRecord = await SalaryCreditMaster.findOne({
            where: {
              name: detail.name,
              companyId: req?.user?.companyId,
              salaryCreditMasterId: {
                [Op.ne]: detail.salaryCreditMasterId,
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
          await SalaryCreditMaster.update(detail, {
            where: {
              salaryCreditMasterId: detail.salaryCreditMasterId,
            },
          });
        } else {
          // Check for duplicates before creating
          const duplicateRecord = await SalaryCreditMaster.findOne({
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
          await SalaryCreditMaster.create(detail);
        }
      }
    }

    return res.status(200).json({ status: 200, message: "Records updated successfully." });
  } catch (error) {
    console.error("Error updating salaryCreditMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteSalaryCreditMaster = async (req, res) => {
  const salaryCreditMasterId = req.params.id;
  try {
    const salaryCreditMaster = await SalaryCreditMaster.findByPk(salaryCreditMasterId);
    if (!salaryCreditMaster) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedSalaryCreditMaster = await SalaryCreditMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          salaryCreditMasterId: salaryCreditMasterId,
        },
      }
    ).then(() => {
      return SalaryCreditMaster.findByPk(salaryCreditMasterId);
    });
    return res.status(200).json({ status: 200, data: updatedSalaryCreditMaster });
  } catch (error) {
    console.error("Error delete salaryCreditMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
