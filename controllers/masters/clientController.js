const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { Client, Country, State, City, Company } = require("../../config/database");

module.exports.getClients = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "clientId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let search = req?.query?.search;

    const unitId = req?.query?.unitId;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (unitId) {
      query["unitId"] = unitId;
    }

    if (search) {
      query[Op.or] = [
        { contactPerson: { [Op.like]: "%" + search + "%" } },
        {
          clientCompanyName: {
            [Op.like]: "%" + search + "%",
          },
        },
      ];
    }

    const clients = await Client.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
        // {
        //   model: Unit,
        //   as: "unitDetail",
        //   attributes: ["unitName"],
        // },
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
      data: [...clients?.rows],
      count: clients?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getClient = async (req, res) => {
  const clientId = req.params.id;
  try {
    if (!clientId) {
      return res.status(400).send({ error: "Client Id Not Found" });
    }
    const company = await Client.findOne({
      where: {
        clientId: clientId,
        status: true,
      },
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        // {
        //   model: Unit,
        //   as: "unitDetail",
        //   attributes: ["unitName"],
        // },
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

module.exports.getAllClients = async (req, res) => {
  try {
    const clients = await Client.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
        isActive: true,
      },
      attributes: ["contactPerson", "clientId", "clientCompanyName"],
    });
    return res.status(200).json({ status: 200, data: clients });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createClient = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const newUnit = await Client.create(data);

    return res.status(200).json({ status: 200, data: newUnit });
  } catch (error) {
    console.error("Error creating client:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateClient = async (req, res) => {
  const clientId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const client = await Client.findByPk(clientId);
    if (!client) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedUnit = await Client.update(data, {
      where: {
        clientId: clientId,
      },
    }).then(() => {
      return Client.findByPk(clientId);
    });
    return res.status(200).json({ status: 200, data: updatedUnit });
  } catch (error) {
    console.error("Error update client:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateClientStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({ error: "Client Status is required/invalid" });
    }

    let clientIds = req.body.clientIds;
    const updatedCompany = await Client.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          clientId: clientIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error update client status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
