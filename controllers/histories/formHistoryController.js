const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { FormHistory, User } = require("../../config/database");
const moment = require("moment");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getFormHistories = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "formHistoryId";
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
        { formHistoryId: { [Op.like]: "%" + search + "%" } },
        { formName: { [Op.like]: "%" + search + "%" } },
        { formUrl: { [Op.like]: "%" + search + "%" } },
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

    const totalCount = await FormHistory.count({
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email"],
        },
      ],
    });

    const formHistories = await FormHistory.findAndCountAll({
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
      data: [...formHistories?.rows],
      count: totalCount,
    });
  } catch (error) {
    console.error("Error get formHistories:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getFormHistoriesExport = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "formHistoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    const search = req?.query?.search;

    const userId = req?.query?.userId;

    let order = [sort, sortOrder];

    let query = { status: true, companyId: req?.user?.companyId };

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

    if (search) {
      query[Op.or] = [
        { formHistoryId: { [Op.like]: "%" + search + "%" } },
        { userId: { [Op.like]: "%" + search + "%" } },
        { formName: { [Op.like]: "%" + search + "%" } },
        { formUrl: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.email$": { [Op.like]: `%${search}%` } },
      ];
    }

    const formHistories = await FormHistory.findAll({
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
      data: formHistories,
    });
  } catch (error) {
    console.error("Error get formHistories:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createFormHistory = async (req, res) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }
    data.createdBy = data.updatedBy = req.user.userId;
    data.companyId = req?.user?.companyId;

    const newFormHistory = await FormHistory.create(data);

    // let updateUserData;
    // if (newFormHistory?.formUrl === "chat") {
    //   updateUserData = {
    //     isOnline: true,
    //     lastSeenDate: null,
    //   };
    // } else {
    //   updateUserData = {
    //     isOnline: false,
    //     lastSeenDate: newFormHistory?.createdAt,
    //   };
    // }

    // await User.update(updateUserData, {
    //   where: { userId: newFormHistory.userId },
    // });

    return res.status(200).send({ status: 200, data: newFormHistory });
  } catch (error) {
    console.error("Error creating new form history:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
