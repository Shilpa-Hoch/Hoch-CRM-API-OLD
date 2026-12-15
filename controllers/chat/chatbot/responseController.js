const { Op } = require("sequelize");
const { paginate } = require("../../../common/pagination");

const { Response, User } = require("../../../config/database");
const { addErrorHandling } = require("../../../common/errorHandling");

module.exports.createResponse = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.length)) {
      return res.status(400).send({ error: "Enter required input" });
    }

    for (const val of data) {
      const createObj = {
        name: val,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
      };

      const response = await Response.findOne({
        where: {
          name: val,
        },
      });

      if (response) {
        return res
          .status(409)
          .json({ error: val + " Response already exists" });
      }
      const newResponse = await Response.create(createObj);
    }
    return res.status(200).json({ status: 200 });

    // return res.status(200).json({ status: 200, data: newResponse });
  } catch (error) {
    console.error("Error creating response:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getResponseWithPagination = async (req, res) => {
  try {
    const page = req.body.page;
    const pageSize = req.body.pageSize;
    const sort = req?.body?.sortedColumn || "responseId";
    const sortOrder = req?.body?.sortOrder || "DESC";
    const search = req?.body?.search;

    let query = {};

    if (search) {
      query[Op.or] = [
        { name: { [Op.like]: "%" + search + "%" } },
        { responseId: { [Op.like]: "%" + search + "%" } },
      ];
    }
    const responses = await Response.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...responses?.rows],
      count: responses?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllResponse = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "responseId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const allresponses = await Response.findAll({
      where: {
        status: true,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allresponses });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getResponse = async (req, res) => {
  const responseId = req?.body?.id;
  try {
    if (!responseId) {
      return res.status(400).send({ error: "Response Id Not Found" });
    }
    const response = await Response.findOne({
      where: {
        responseId: responseId,
      },
    });
    return res.status(200).json({ status: 200, data: response });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateResponse = async (req, res) => {
  const data = req.body;
  try {
    if (!(data && data?.name && data?.responseId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const responseId = data?.responseId;

    const response = await Response.findByPk(responseId);
    if (!response) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await Response.findOne({
      where: {
        responseId: { [Op.ne]: responseId },
        name: data?.name,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Response already exists" });
    }

    const updatedResponse = await Response.update(data, {
      where: {
        responseId: responseId,
      },
    }).then(() => {
      return Response.findByPk(responseId);
    });
    return res.status(200).json({ status: 200, data: updatedResponse });
  } catch (error) {
    console.error("Error update response:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateResponseStatus = async (req, res) => {
  const status = req?.body?.status?.toString();
  try {
    if (!status || !["true", "false"].includes(status)) {
      return res
        .status(400)
        .send({ error: "Response Status is required/invalid" });
    }

    let responseIds = req.body.responseIds;
    const updatedData = await Response.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          responseId: responseIds,
        },
      }
    );
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update response status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
