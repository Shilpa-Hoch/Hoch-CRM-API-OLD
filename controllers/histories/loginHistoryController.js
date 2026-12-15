const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { LoginHistory, User } = require("../../config/database");
const moment = require("moment");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getLoginHistories = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "loginHistoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const search = req?.query?.search;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;

    let order = [sort, sortOrder];

    let query = { status: true, companyId: req?.user?.companyId };

    if (search) {
      query[Op.or] = [
        { userId: { [Op.like]: "%" + search + "%" } },
        { loginHistoryId: { [Op.like]: "%" + search + "%" } },
        { ipv4Address: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.email$": { [Op.like]: `%${search}%` } },
      ];
    }

    const authUser = req?.user;
    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const totalCount = await LoginHistory.count({
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email"],
        },
      ],
    });

    const loginHistories = await LoginHistory.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email"],
        },
      ],
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...loginHistories?.rows],
      count: totalCount,
    });
  } catch (error) {
    console.error("Error get loginHistories:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLoginHistoriesExport = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "loginHistoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const search = req?.query?.search;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;

    let order = [sort, sortOrder];

    let query = { status: true, companyId: req?.user?.companyId };

    const authUser = req?.user;
    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    if (search) {
      query[Op.or] = [
        { userId: { [Op.like]: "%" + search + "%" } },
        { loginHistoryId: { [Op.like]: "%" + search + "%" } },
        { ipv4Address: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.email$": { [Op.like]: `%${search}%` } },
      ];
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const loginHistories = await LoginHistory.findAll({
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email"],
        },
      ],
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      data: loginHistories,
    });
  } catch (error) {
    console.error("Error get loginHistories:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
