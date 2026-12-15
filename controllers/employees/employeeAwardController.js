const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { paginate } = require("../../common/pagination");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");
const { AwardMaster, Employee, EmailNotification, SampleTemplate, Company, User } = require("../../config/database");
const { EmployeeAward } = require("../../config/database");
const { addNotification } = require("../notification/notificationController");
const { Op } = require("sequelize");
module.exports.assignEmployeeAward = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.awardId && data?.employeeId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    let employee = await Employee.findOne({
      where: {
        employeeId: data?.employeeId,
        status: true,
        companyId: req?.user?.companyId,
      },
      attributes: ["userId", "firstName", "lastName"],
    });

    data.userId = employee?.userId;
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const newAward = await EmployeeAward.create(data);

    let userIds = await User.findAll({
      where: {
        [Op.or]: [{ isHr: true }, { isAdmin: true }],
        companyId: req?.user?.companyId,
      },
      attributes: ["userId", "firstName", "lastName"],
    });

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/appreciation`;
        notificationObj.description = `${employee?.firstName || ""}  ${employee?.lastName || ""} have received an award for outstanding performance! 🏆`;
        notificationObj.heading = "Congratulations! 🎉";
        notificationObj.priorityId = 7;
        notificationObj.type = "award";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }

    const notificationObj = {};
    notificationObj.senderId = req?.user?.userId;
    notificationObj.receiverId = employee?.userId;
    notificationObj.link = `/appreciation`;
    notificationObj.description = `${employee?.firstName || ""}  ${employee?.lastName || ""} have received an award for outstanding performance! 🏆`;
    notificationObj.heading = "Congratulations! 🎉";
    notificationObj.priorityId = 7;
    notificationObj.type = "award";
    notificationObj.date = new Date();
    notificationObj.companyId = req?.user?.companyId;
    addNotification(notificationObj, req);

    await this.sendAwardReceivedMail(req, data);

    return res.status(200).json({ status: 200, data: newAward });
  } catch (error) {
    console.error("Error assign employee award:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.sendAwardReceivedMail = async (req, mailData) => {
  try {
    const companyDetail = await Company.findByPk(mailData.companyId);
    const awardDetail = await AwardMaster.findByPk(mailData.awardId);
    const userDetail = await User.findByPk(mailData.userId);

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Award_Received_email",
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Award_Received_email",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;

      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = req?.user?.companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      const newTemplate = await EmailNotification.create(data);
      return res.status(200).json({ status: 200, data: newTemplate });
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    const replacements = {
      award_name: awardDetail?.name,
      company_logo: companyDetail?.logoImage,
      company_name: companyDetail?.name,
    };

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMail(req?.user?.companyId, userDetail.email, sampleData.subject, body);
    }

    return { message: "Mail Send" };
  } catch (error) {
    console.error("Send Award Received Mail Error :", error);
    let newErr = addErrorHandling(req, error);
  }
};

module.exports.getAllEmployeeAwards = async (req, res) => {
  const employeeId = req?.params?.employeeId;
  try {
    const sort = req?.query?.sortedColumn || "employeeAwardId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const awards = await EmployeeAward.findAll({
      where: {
        status: true,
        isActive: true,
        employeeId: employeeId,
        companyId: req?.user?.companyId,
      },

      include: [
        {
          model: AwardMaster,
          as: "employeeAwardsDetail",
          required: false,
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: awards });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmployeeAwards = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "employeeAwardId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let userId = req?.query?.userId;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };
    if (userId) {
      query["userId"] = userId;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    const awards = await EmployeeAward.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Employee,
          as: "employeeDetails",
          required: false,
          attributes: ["firstName", "lastName"],
        },
        {
          model: AwardMaster,
          as: "employeeAwardDetail",
          required: false,
          attributes: ["name", "icon"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: awards?.rows,
      count: awards?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmployeeAward = async (req, res) => {
  const employeeAwardId = req.params.id;
  try {
    if (!employeeAwardId) {
      return res.status(400).send({ error: "Employee Award Id Not Found" });
    }
    const award = await EmployeeAward.findOne({
      where: {
        employeeAwardId: employeeAwardId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: award });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeAward = async (req, res) => {
  const employeeAwardId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.awardId && data?.employeeId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    const employeeAward = await EmployeeAward.findByPk(employeeAwardId);
    if (!employeeAward) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    let employee = await Employee.findOne({
      where: { employeeId: data?.employeeId, status: true },
      attributes: ["userId"],
    });

    data.userId = employee?.userId;
    data.updatedBy = req?.user?.userId;

    const updatedEmployeeAward = await EmployeeAward.update(data, {
      where: {
        employeeAwardId: employeeAwardId,
      },
    }).then(() => {
      return EmployeeAward.findByPk(employeeAwardId);
    });
    return res.status(200).json({ status: 200, data: updatedEmployeeAward });
  } catch (error) {
    console.error("Error update employeeAward:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
