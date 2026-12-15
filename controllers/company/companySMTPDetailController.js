const { CompanySMTPDetail } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getSMTPDetails = async (req, res) => {
  const companyId = req.user?.companyId;
  try {
    if (!companyId) {
      return res.status(400).send({ error: "Company Id Not Found" });
    }
    const companySMTPDetail = await CompanySMTPDetail.findOne({
      where: {
        companyId: companyId,
        status: true,
      },
    });
    return res.status(200).json({ status: 200, data: companySMTPDetail });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getSMTPDetail = async (req, res) => {
  const companySMTPDetailId = req.params.id;
  try {
    if (!companySMTPDetailId) {
      return res.status(400).send({ error: "Company Id Not Found" });
    }
    const companySMTPDetail = await CompanySMTPDetail.findOne({
      where: {
        companySMTPDetailId: companySMTPDetailId,
        status: true,
      },
    });
    return res.status(200).json({ status: 200, data: companySMTPDetail });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createCompanySMTP = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const newCompanySMTP = await CompanySMTPDetail.create(data);

    return res.status(200).json({ status: 200, data: newCompanySMTP });
  } catch (error) {
    console.error("Error creating company SMTP:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateCompanySMTP = async (req, res) => {
  const companySMTPDetailId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const companySMTPDetail = await CompanySMTPDetail.findByPk(companySMTPDetailId);
    if (!companySMTPDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedCompanySMTP = await CompanySMTPDetail.update(data, {
      where: {
        companySMTPDetailId: companySMTPDetailId,
      },
    }).then(() => {
      return CompanySMTPDetail.findByPk(companySMTPDetailId);
    });
    return res.status(200).json({ status: 200, data: updatedCompanySMTP });
  } catch (error) {
    console.error("Error update company SMTP:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteCompanySMTP = async (req, res) => {
  const companySMTPDetailId = req.params.id;
  try {
    const invoiceDetail = await CompanySMTPDetail.findByPk(companySMTPDetailId);
    if (!invoiceDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await CompanySMTPDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          companySMTPDetailId: companySMTPDetailId,
        },
      }
    ).then(() => {
      return CompanySMTPDetail.findByPk(companySMTPDetailId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete company SMTP detail:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
