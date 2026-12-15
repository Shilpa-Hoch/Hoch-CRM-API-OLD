const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { SalaryDebitMaster } = require("../../config/database");

module.exports.getAllSalaryDebitMasters = async (req, res) => {
  try {
    const allSalaryDebitMasters = await SalaryDebitMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: allSalaryDebitMasters });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createMultipleDebitMaster = async (req, res) => {
  try {
    let data = req.body.salaryDebitMasters;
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
      const newSalaryCreditMasters = await SalaryDebitMaster.bulkCreate(data);
      return res.status(200).json({ status: 200, data: newSalaryCreditMasters });
    }

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error creating multiple SalaryDebitMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSalaryDebitMaster = async (req, res) => {
  const data = req.body;
  try {
    if (data?.salaryDebitMasters?.length) {
      // Handle records to delete
      if (data?.recordsToDelete?.length) {
        for (let salaryDebitMasterId of data.recordsToDelete) {
          const removeData = {
            updatedBy: req?.user?.userId,
            status: false,
          };

          await SalaryDebitMaster.update(removeData, {
            where: {
              salaryDebitMasterId: salaryDebitMasterId,
            },
          });
        }
      }

      // Handle records to update or create
      for (let detail of data.salaryDebitMasters) {
        if (detail?.salaryDebitMasterId) {
          // Check for duplicates before updating
          const existingRecord = await SalaryDebitMaster.findOne({
            where: {
              name: detail.name,
              companyId: req?.user?.companyId,
              salaryDebitMasterId: {
                [Op.ne]: detail.salaryDebitMasterId,
              },
              status: true, // Only consider active records for duplication
            },
          });

          if (existingRecord) {
            return res.status(400).json({
              status: 400,
              error: `Duplicate entry found.`,
            });
          }

          // Update existing record
          detail.updatedBy = req?.user?.userId;
          await SalaryDebitMaster.update(detail, {
            where: {
              salaryDebitMasterId: detail.salaryDebitMasterId,
            },
          });
        } else {
          // Check for duplicates before creating
          const duplicateRecord = await SalaryDebitMaster.findOne({
            where: {
              name: detail.name,
              companyId: req?.user?.companyId,
              status: true, // Only consider active records for duplication
            },
          });

          if (duplicateRecord) {
            return res.status(400).json({
              status: 400,
              error: `Duplicate entry found.`,
            });
          }

          // Create new record
          detail.companyId = req?.user?.companyId;
          detail.createdBy = detail.updatedBy = req?.user?.userId;
          await SalaryDebitMaster.create(detail);
        }
      }
    }

    return res.status(200).json({ status: 200, message: "Records updated successfully." });
  } catch (error) {
    console.error("Error updating salaryDebitMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteSalaryDebitMaster = async (req, res) => {
  const salaryDebitMasterId = req.params.id;
  try {
    const salaryDebitMaster = await SalaryDebitMaster.findByPk(salaryDebitMasterId);
    if (!salaryDebitMaster) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedSalaryDebitMaster = await SalaryDebitMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          salaryDebitMasterId: salaryDebitMasterId,
        },
      }
    ).then(() => {
      return SalaryDebitMaster.findByPk(salaryDebitMasterId);
    });
    return res.status(200).json({ status: 200, data: updatedSalaryDebitMaster });
  } catch (error) {
    console.error("Error delete salaryDebitMaster:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
