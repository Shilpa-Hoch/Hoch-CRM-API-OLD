const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { ModulePrice, Country, FormMaster } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getModulePrices = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "modulePriceId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const countryId = req?.query?.countryId;
    const roleId = req?.query?.roleId;

    let query = {
      status: true,
    };

    if (countryId) {
      query["countryId"] = countryId;
    }
    if (roleId) {
      query["roleId"] = roleId;
    }

    const modulePrices = await ModulePrice.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...modulePrices?.rows],
      count: modulePrices?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getModulePrice = async (req, res) => {
  const modulePriceId = req.params.id;
  try {
    if (!modulePriceId) {
      return res.status(400).send({ error: "ModulePrice Id Not Found" });
    }
    const modulePrice = await ModulePrice.findOne({
      where: {
        modulePriceId: modulePriceId,
        status: true,
      },
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: modulePrice });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllModulePriceByCountry = async (req, res) => {
  const countryId = req?.params?.countryId;
  try {
    const modulePrices = await ModulePrice.findAll({
      where: {
        countryId: countryId,
        status: true,
      },
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: modulePrices });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createModulesPrice = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await ModulePrice.findOne({
      where: {
        countryId: data?.countryId,
        roleId: data?.roleId,
        status: true,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Module Price is already registered." });
    }

    const newModulePrice = await ModulePrice.create(data);

    return res.status(200).json({ status: 200, data: newModulePrice });
  } catch (error) {
    console.error("Error creating modulePrice:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateModulePrice = async (req, res) => {
  const modulePriceId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const modulePrice = await ModulePrice.findByPk(modulePriceId);
    if (!modulePrice) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const checkAlreadyExists = await ModulePrice.findOne({
      where: {
        modulePriceId: { [Op.ne]: modulePriceId },
        countryId: data?.countryId,
        roleId: data?.roleId,
        status: true,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Module Price is already registered." });
    }

    data.updatedBy = req?.user?.userId;

    const updatedModulePrice = await ModulePrice.update(data, {
      where: {
        modulePriceId: modulePriceId,
      },
    }).then(() => {
      return ModulePrice.findByPk(modulePriceId);
    });

    return res.status(200).json({ status: 200, data: updatedModulePrice });
  } catch (error) {
    console.error("Error update modulePrice:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
