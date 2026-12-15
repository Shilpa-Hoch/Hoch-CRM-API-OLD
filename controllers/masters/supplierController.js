const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { Supplier, Country, State, City, Company } = require("../../config/database");

module.exports.getSuppliers = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "supplierId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let search = req?.query?.search;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [
        { supplierId: { [Op.like]: "%" + search + "%" } },
        { supplierName: { [Op.like]: "%" + search + "%" } },
        { "$company.name$": { [Op.like]: `%${search}%` } },
        { supplierCompanyName: { [Op.like]: "%" + search + "%" } },
      ];
    }
    const suppliers = await Supplier.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: State,
          as: "stateDetail",
          attributes: ["name"],
        },
        {
          model: City,
          as: "cityDetail",
          attributes: ["name"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...suppliers?.rows],
      count: suppliers?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getSupplier = async (req, res) => {
  const supplierId = req.params.id;
  try {
    if (!supplierId) {
      return res.status(400).send({ error: "Supplier Id Not Found" });
    }
    const supplier = await Supplier.findOne({
      where: {
        supplierId: supplierId,
        status: true,
      },
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: State,
          as: "stateDetail",
          attributes: ["name"],
        },
        {
          model: City,
          as: "cityDetail",
          attributes: ["name"],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: supplier });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
        isActive: true,
      },
      attributes: ["supplierCompanyName", "supplierId", "supplierName"],
    });
    return res.status(200).json({ status: 200, data: suppliers });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createSupplier = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const newSupplier = await Supplier.create(data);

    return res.status(200).json({ status: 200, data: newSupplier });
  } catch (error) {
    console.error("Error creating supplier:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSupplier = async (req, res) => {
  const supplierId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const supplier = await Supplier.findByPk(supplierId);
    if (!supplier) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedSupplier = await Supplier.update(data, {
      where: {
        supplierId: supplierId,
      },
    }).then(() => {
      return Supplier.findByPk(supplierId);
    });
    return res.status(200).json({ status: 200, data: updatedSupplier });
  } catch (error) {
    console.error("Error update supplier:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateSupplierStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({ error: "Supplier Status is required/invalid" });
    }

    let supplierIds = req.body.supplierIds;
    const updatedSupplier = await Supplier.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          supplierId: supplierIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedSupplier });
  } catch (error) {
    console.error("Error update supplier status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
