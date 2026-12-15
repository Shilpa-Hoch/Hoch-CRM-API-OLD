const { Op } = require("sequelize");
const { Country, CountryTimezone } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getAllCountries = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "name";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let query = { status: true };

    let search = req?.query?.search;

    if (search) {
      query["name"] = {
        [Op.like]: search + "%",
      };
    }

    const countries = await Country.findAll({
      where: query,
      // include: [
      //   {
      //     model: User,
      //     as: "createdByUser",
      //     attributes: ["firstName", "lastName"],
      //   },
      //   {
      //     model: User,
      //     as: "updatedByUser",
      //     attributes: ["firstName", "lastName"],
      //   },
      // ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      data: countries,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.getCountries = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "countryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = { status: true };
    let search = req?.query?.search;

    if (search) {
      query[Op.or] = [{ name: { [Op.like]: "%" + search + "%" } }, { countryId: { [Op.like]: "%" + search + "%" } }, { currencyName: { [Op.like]: "%" + search + "%" } }];
    }
    const countries = await Country.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      distinct: true,
      include: [
        {
          model: CountryTimezone,
          as: "countryTimezones",
          attributes: ["timezone"],
        },
        // {
        //   model: User,
        //   as: "updatedByUser",
        //   attributes: ["firstName", "lastName"],
        // },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...countries?.rows],
      count: countries?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.createCountry = async (req, res) => {
  try {
    let data = req.body;
    data.timezones = JSON.parse(data?.timezones);
    if (!(data && data?.name && data.countryCode && data?.timezones?.length)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;

    if (req?.files?.currencySymbol?.length) {
      data.currencySymbol = req.files.currencySymbol[0].location;
    }

    const country = await Country.findOne({
      where: {
        name: data?.name,
        status: true,
      },
    });

    if (country) {
      return res.status(409).json({ error: "Country already exists" });
    }

    const newData = await Country.create(data);

    const addData = data.timezones.map((val) => {
      val.countryId = newData.countryId;
      return val;
    });

    await CountryTimezone.bulkCreate(addData);
    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating country:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTimezoneFromCountry = async (req, res) => {
  const countryId = req.params.countryId;
  try {
    const sort = req?.query?.sortedColumn || "timezone";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let query = { status: true, countryId: countryId };

    let search = req?.query?.search;

    if (search) {
      query["timezone"] = {
        [Op.like]: search + "%",
      };
    }

    const countryWiseTimezones = await CountryTimezone.findAll({
      where: query,
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      message: "Success",
      data: countryWiseTimezones,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};
