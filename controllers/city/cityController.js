const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { City, State, Country } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getAllCitiesFromState = async (req, res) => {
  const stateId = req.params.stateId;
  try {
    const sort = req?.query?.sortedColumn || "name";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let search = req?.query?.search;

    let query = { status: true, stateId: stateId };
    if (search) {
      query["name"] = {
        [Op.like]: search + "%",
      };
    }

    const cities = await City.findAll({
      where: query,
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      message: "Success",
      data: cities,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.getAllCities = async (req, res) => {
  try {
    let search = req?.query?.search;

    let query = { status: true };
    if (search) {
      query["name"] = {
        [Op.like]: search + "%",
      };
    }

    const cities = await City.findAll({
      where: query,
    });

    return res.status(200).json({
      status: 200,
      message: "Success",
      data: cities,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.getCities = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "cityId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = { status: true };

    let search = req?.query?.search;
    if (search) {
      query[Op.or] = [
        { name: { [Op.like]: "%" + search + "%" } },
        { cityId: { [Op.like]: "%" + search + "%" } },
        { "$stateName.name$": { [Op.like]: `%${search}%` } },
        { "$countryName.name$": { [Op.like]: `%${search}%` } },
      ];
    }
    const cities = await City.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: State,
          as: "stateName",
          attributes: ["name"],
        },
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
      data: [...cities?.rows],
      count: cities?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.createCity = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name && data.stateId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;

    const city = await City.findOne({
      where: {
        name: data?.name,
        stateId: data?.stateId,
        status: true,
      },
    });

    if (city) {
      return res.status(409).json({ error: "City already exists" });
    }

    const newData = await City.create(data);
    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating city:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
