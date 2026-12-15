const { Op } = require("sequelize");
const { Country, State } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getStatesFromCountry = async (req, res) => {
  const countryId = req.params.countryId;
  try {
    const sort = req?.query?.sortedColumn || "name";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let query = { status: true, countryId: countryId };

    let search = req?.query?.search;

    if (search) {
      query["name"] = {
        [Op.like]: search + "%",
      };
    }

    const states = await State.findAll({
      where: query,
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      message: "Success",
      data: states,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.getAllStates = async (req, res) => {
  try {
    let query = { status: true };

    let search = req?.query?.search;

    if (search) {
      query["name"] = {
        [Op.like]: search + "%",
      };
    }

    const states = await State.findAll({ where: query });

    return res.status(200).json({
      status: 200,
      message: "Success",
      data: states,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.getStates = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "stateId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let search = req?.query?.search;

    let query = { status: true };
    if (search) {
      query[Op.or] = [{ name: { [Op.like]: "%" + search + "%" } }, { stateId: { [Op.like]: "%" + search + "%" } }, { "$countryName.name$": { [Op.like]: `%${search}%` } }];
    }

    const States = await State.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Country,
          as: "countryName",
          attributes: ["name"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...States?.rows],
      count: States?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.createState = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name && data.countryId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;

    const state = await State.findOne({
      where: {
        name: data?.name,
        countryId: data?.countryId,
        status: true,
      },
    });

    if (state) {
      return res.status(409).json({ error: "State already exists" });
    }

    const newData = await State.create(data);
    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating state:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
