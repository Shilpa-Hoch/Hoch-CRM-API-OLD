const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { InterviewType } = require("../../config/database");

module.exports.getInterviewTypes = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "interviewTypeId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    const interviewTypes = await InterviewType.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...interviewTypes?.rows],
      count: interviewTypes?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getInterviewType = async (req, res) => {
  const interviewTypeId = req.params.id;
  try {
    if (!interviewTypeId) {
      return res.status(400).send({ error: "InterviewType Id Not Found" });
    }
    const interviewType = await InterviewType.findOne({
      where: {
        interviewTypeId: interviewTypeId,
        status: true,
      },
    });
    return res.status(200).json({ status: 200, data: interviewType });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllInterviewTypes = async (req, res) => {
  try {
    const interviewTypes = await InterviewType.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
        isActive: true,
      },
      attributes: ["interviewType", "interviewTypeId"],
    });
    return res.status(200).json({ status: 200, data: interviewTypes });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createInterviewType = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const interviewTypeDetail = await InterviewType.findOne({
      where: {
        interviewType: data?.interviewType,
        status: true,
      },
    });

    if (interviewTypeDetail) {
      return res.status(409).json({ error: "Interview Type already exist" });
    }

    const newInterviewType = await InterviewType.create(data);

    return res.status(200).json({ status: 200, data: newInterviewType });
  } catch (error) {
    console.error("Error creating interviewType:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateInterviewType = async (req, res) => {
  const interviewTypeId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const interviewType = await InterviewType.findByPk(interviewTypeId);
    if (!interviewType) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await InterviewType.findOne({
      where: {
        interviewTypeId: { [Op.ne]: interviewTypeId },
        interviewType: data?.interviewType,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Interview Type already exist" });
    }

    const updatedInterviewType = await InterviewType.update(data, {
      where: {
        interviewTypeId: interviewTypeId,
      },
    }).then(() => {
      return InterviewType.findByPk(interviewTypeId);
    });
    return res.status(200).json({ status: 200, data: updatedInterviewType });
  } catch (error) {
    console.error("Error update interviewType:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateInterviewTypeStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({ error: "InterviewType Status is required/invalid" });
    }

    let interviewTypeIds = req.body.interviewTypeIds;
    const updatedInterviewType = await InterviewType.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          interviewTypeId: interviewTypeIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedInterviewType });
  } catch (error) {
    console.error("Error update interviewType status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteInterviewType = async (req, res) => {
  const interviewTypeId = req.params.id;
  try {
    const interviewType = await InterviewType.findByPk(interviewTypeId);
    if (!interviewType) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedInterviewType = await InterviewType.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          interviewTypeId: interviewTypeId,
        },
      }
    ).then(() => {
      return InterviewType.findByPk(interviewTypeId);
    });
    return res.status(200).json({ status: 200, data: updatedInterviewType });
  } catch (error) {
    console.error("Error delete interviewType:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
