const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { CompanyPay, Company } = require("../../config/database");

module.exports.getCompanyPays = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "companyPayId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const companyId = req?.query?.companyId;

    let query = {
      status: true,
    };
    if (companyId) {
      query["companyId"] = companyId;
    }
    if (!req?.user?.isSuperAdmin) {
      query["companyId"] = req?.user?.companyId;
    }
    const companyPays = await CompanyPay.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...companyPays?.rows],
      count: companyPays?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCompanyPay = async (req, res) => {
  const companyPayId = req.params.id;
  try {
    if (!companyPayId) {
      return res.status(400).send({ error: "Company Pay Id Not Found" });
    }
    const companyPay = await CompanyPay.findOne({
      where: {
        companyPayId: companyPayId,
      },
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: companyPay });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createCompanyPay = async (req, res) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const checkAlreadyExists = await CompanyPay.findOne({
      where: {
        companyId: data?.companyId,
        isActive: true,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({
        error: "Company Pay detail already exists.",
      });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    const newData = await CompanyPay.create(data);

    return res.status(200).json({
      status: 200,
      data: newData,
      message: "Company pay added successfully.",
    });
  } catch (error) {
    console.error("Error creating employee module:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCompanyPay = async (req, res) => {
  const companyPayId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const companyPay = await CompanyPay.findByPk(companyPayId);
    if (!companyPay) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedCompanyPay = await CompanyPay.update(data, {
      where: {
        companyPayId: companyPayId,
      },
    }).then(() => {
      return CompanyPay.findByPk(companyPayId);
    });
    return res.status(200).json({ status: 200, data: updatedCompanyPay });
  } catch (error) {
    console.error("Error update company pay:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCompanyPayStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({
        error: "Company pay Status is required/invalid",
      });
    }
    let companyPayIds = req.body.companyPayIds;

    const updatedCompanyPay = await CompanyPay.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          companyPayId: companyPayIds,
        },
      }
    );
    return res.status(200).json({ status: 200, data: updatedCompanyPay });
  } catch (error) {
    console.error("Error update company pay:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
