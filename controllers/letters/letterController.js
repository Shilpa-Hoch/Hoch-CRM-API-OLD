const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { Letter, User } = require("../../config/database");

module.exports.getLetters = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "id";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const search = req?.query?.search;

    let order = [sort, sortOrder];
    if (sort === "createdBy") {
      order = [{ model: User, as: "createdByUser" }, "firstName", sortOrder];
    }
    if (sort === "updatedBy") {
      order = [{ model: User, as: "updatedByUser" }, "firstName", sortOrder];
    }

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [
        { name: { [Op.like]: "%" + search + "%" } },
        // { lastName: { [Op.like]: "%" + search + "%" } },
      ];
    }

    const letters = await Letter.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...letters?.rows],
      count: letters?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLetter = async (req, res) => {
  const letterId = req.params.id;
  try {
    if (!letterId) {
      return res.status(400).send({ error: "letter Id Not Found" });
    }
    const letter = await Letter.findOne({
      where: {
        letterId: letterId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: letter });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createLetter = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const letter = await Letter.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (letter) {
      return res.status(409).json({ error: "Letter already exists" });
    }
    const newLetter = await Letter.create(data);
    return res.status(200).json({ status: 200, data: newLetter });
  } catch (error) {
    console.error("Error creating letter:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateLetter = async (req, res) => {
  const letterId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    const letter = await Letter.findByPk(letterId);
    if (!letter) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await Letter.findOne({
      where: {
        letterId: { [Op.ne]: letterId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Letter already exists" });
    }

    const updatedLetter = await Letter.update(data, {
      where: {
        letterId: letterId,
      },
    }).then(() => {
      return Letter.findByPk(letterId, {
        include: [
          {
            model: User,
            as: "createdByUser",
            attributes: ["firstName", "lastName"],
          },
          {
            model: User,
            as: "updatedByUser",
            attributes: ["firstName", "lastName"],
          },
        ],
      });
    });
    return res.status(200).json({ status: 200, data: updatedLetter });
  } catch (error) {
    console.error("Error update letter:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteLetter = async (req, res) => {
  const letterId = req.params.id;
  const data = req.body;
  try {
    const letter = await Letter.findByPk(letterId);
    if (!letter) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const updatedLetter = await Letter.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          letterId: letterId,
        },
      }
    ).then(() => {
      return Letter.findByPk(letterId);
    });
    return res.status(200).json({ status: 200, data: updatedLetter });
  } catch (error) {
    console.error("Error delete letter:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
