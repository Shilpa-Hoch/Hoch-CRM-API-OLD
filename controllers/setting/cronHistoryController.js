const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { CronHistory, Company } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { autoApproveLeave } = require("../../common/autoApproveLeaveCron");
const { addAbsentLeaveCron } = require("../../common/addAbsentLeaveCron");
const { logoutAndUpdateTime, addAttendanceLeave } = require("../../common/attendanceLeaveCron");
const { addDSRLeave } = require("../../common/dsrLeaveCron");
const { addLateMark } = require("../../common/addLateMarkCron");

module.exports.getCronHistories = async (req, res) => {
  try {
    const authUser = req?.user;
    const page = req.body.page;
    const pageSize = req.body.pageSize;
    const sort = req?.body?.sortedColumn || "cronHistoryId";
    const sortOrder = req?.body?.sortOrder || "DESC";

    const companyId = req?.body?.companyId;
    const search = req?.body?.search;

    // const fromDate = req?.query?.fromDate;
    // const toDate = req?.query?.toDate;

    let query = {
      status: true,
    };

    if (!authUser?.isSuperAdmin) {
      if (authUser?.userType !== "crmManageUser") {
        query["companyId"] = authUser.companyId;
      }
    }
    if (companyId) {
      query["companyId"] = companyId;
    }
    if (search) {
      query[Op.or] = [
        { cronHistoryId: { [Op.like]: "%" + search + "%" } },
        { cronName: { [Op.like]: "%" + search + "%" } },
        { cronStatus: { [Op.like]: "%" + search + "%" } },
        { "$company.name$": { [Op.like]: `%${search}%` } },
      ];
    }

    // if (fromDate && toDate) {
    //   query["createdAt"] = {
    //     [Op.gte]: fromDate, // Greater than or equal to selected date
    //     [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
    //   };
    // }

    const cronHistories = await CronHistory.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
          required: true,
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...cronHistories?.rows],
      count: cronHistories?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.runManuallyCron = async (req, res) => {
  try {
    let data = req?.body;

    const cronName = data?.cronName;
    let cronRunDate = data.cronRunDate;
    let companyId = req?.user?.companyId;

    if (!data || !cronName) {
      return res.status(400).send({ error: "Cron Name is required" });
    }
    if (cronName === "Auto leave approve") {
      await autoApproveLeave(companyId, cronName, cronRunDate);
    }
    if (cronName === "Add absent leave") {
      await addAbsentLeaveCron(companyId, cronName, cronRunDate);
    }
    if (cronName === "Auto logout") {
      await logoutAndUpdateTime(companyId, cronName, cronRunDate);
    }
    if (cronName === "Add DSR leave") {
      await addDSRLeave(companyId, cronName, cronRunDate);
    }
    if (cronName === "Add late mark") {
      await addLateMark(companyId, cronName, cronRunDate);
    }
    if (cronName === "Add attendance leave") {
      await addAttendanceLeave(companyId, cronName, cronRunDate);
    }

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error run cron manually:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
