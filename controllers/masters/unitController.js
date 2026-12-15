const { paginate } = require("../../common/pagination");
const { Unit, Country, State, City, Company } = require("../../config/database");
const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getUnits = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "unitId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const companyId = req?.query?.companyId;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (companyId) {
      query["companyId"] = companyId;
    }

    const units = await Unit.findAndCountAll({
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
      data: [...units?.rows],
      count: units?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getUnit = async (req, res) => {
  const unitId = req.params.id;
  try {
    if (!unitId) {
      return res.status(400).send({ error: "Unit Id Not Found" });
    }
    const company = await Unit.findOne({
      where: {
        unitId: unitId,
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
    return res.status(200).json({ status: 200, data: company });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllUnits = async (req, res) => {
  try {
    const units = await Unit.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
        isActive: true,
      },
      attributes: ["unitName", "unitId"],
    });
    return res.status(200).json({ status: 200, data: units });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createUnit = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const unit = await Unit.findOne({
      where: {
        unitName: data?.unitName,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (unit) {
      return res.status(409).json({ error: "Unit already exists" });
    }

    const newUnit = await Unit.create(data);

    return res.status(200).json({ status: 200, data: newUnit });
  } catch (error) {
    console.error("Error creating unit:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateUnit = async (req, res) => {
  const unitId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const unit = await Unit.findByPk(unitId);
    if (!unit) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await Unit.findOne({
      where: {
        unitId: { [Op.ne]: unitId },
        unitName: data?.unitName,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Unit already exists" });
    }

    const updatedUnit = await Unit.update(data, {
      where: {
        unitId: unitId,
      },
    }).then(() => {
      return Unit.findByPk(unitId);
    });
    return res.status(200).json({ status: 200, data: updatedUnit });
  } catch (error) {
    console.error("Error update unit:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateUnitStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({ error: "Unit Status is required/invalid" });
    }

    let unitIds = req.body.unitIds;
    const updatedCompany = await Unit.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          unitId: unitIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error update unit status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
