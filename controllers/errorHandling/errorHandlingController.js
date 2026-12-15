const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { User, ErrorHandling, FormMaster, Company } = require("../../config/database");
const moment = require("moment/moment");
const ExcelJS = require("exceljs");
const { sendEmailWithAttachment } = require("../../common/errorHandlingCron");

module.exports.getErrorHandlings = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "errorHandlingId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const companyId = req?.query?.companyId;
    const fromCron = req?.query?.fromCron || false;
    const parentId = req?.query?.parentId;
    const roleId = req?.query?.roleId;
    const userId = req?.query?.userId;
    const search = req?.query?.search;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    let query = {
      status: true,
    };

    if (fromCron) {
      query["isCronError"] = true;
    }
    if (companyId) {
      query["companyId"] = companyId;
    }
    if (parentId) {
      query["parentId"] = parentId;
    }
    if (roleId) {
      query["roleId"] = roleId;
    }
    if (userId) {
      query["userId"] = userId;
    }

    if (search) {
      query[Op.or] = [
        { errorHandlingId: { [Op.like]: "%" + search + "%" } },
        { method: { [Op.like]: "%" + search + "%" } },
        { apiEndPoint: { [Op.like]: "%" + search + "%" } },
        { errorMessage: { [Op.like]: "%" + search + "%" } },
        { queryParams: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
        { "$moduleDetail.linkName$": { [Op.like]: `%${search}%` } },
        { "$formDetail.linkName$": { [Op.like]: `%${search}%` } },
        { "$company.name$": { [Op.like]: `%${search}%` } },
      ];
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const errorHandlings = await ErrorHandling.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
          required: false,
        },
        {
          model: FormMaster,
          as: "formDetail",
          attributes: ["linkName", "roleId"],
          required: false,
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
          required: false,
        },
        {
          model: User,
          as: "userDetail",
          required: false,
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...errorHandlings?.rows],
      count: errorHandlings?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.exportErrorHandling = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "errorHandlingId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const companyId = req?.query?.companyId;
    const parentId = req?.query?.parentId;
    const roleId = req?.query?.roleId;
    const userId = req?.query?.userId;
    const search = req?.query?.search;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    const fromCron = req?.query?.fromCron || false;

    let query = {
      status: true,
    };
    if (fromCron) {
      query["isCronError"] = true;
    }

    if (companyId) query["companyId"] = companyId;
    if (parentId) query["parentId"] = parentId;
    if (roleId) query["roleId"] = roleId;
    if (userId) query["userId"] = userId;

    if (search) {
      query[Op.or] = [
        { errorHandlingId: { [Op.like]: "%" + search + "%" } },
        { method: { [Op.like]: "%" + search + "%" } },
        { apiEndPoint: { [Op.like]: "%" + search + "%" } },
        { errorMessage: { [Op.like]: "%" + search + "%" } },
        { queryParams: { [Op.like]: "%" + search + "%" } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
        { "$moduleDetail.linkName$": { [Op.like]: `%${search}%` } },
        { "$formDetail.linkName$": { [Op.like]: `%${search}%` } },
        { "$company.name$": { [Op.like]: `%${search}%` } },
      ];
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate,
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"),
      };
    }

    // Use findAll instead of findAndCountAll with a limit for record control
    const errorHandlings = await ErrorHandling.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
          required: false,
        },
        {
          model: FormMaster,
          as: "formDetail",
          attributes: ["linkName", "roleId"],
          required: false,
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
          required: false,
        },
        {
          model: User,
          as: "userDetail",
          required: false,
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    if (errorHandlings && errorHandlings.length > 0) {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Errors");

      worksheet.columns = [
        { header: "Error Handling ID", key: "errorHandlingId" },
        { header: "Company Name", key: "companyName" },
        { header: "User First Name", key: "userFirstName" },
        { header: "User Last Name", key: "userLastName" },
        { header: "Method", key: "method" },
        { header: "API Endpoint", key: "apiEndPoint" },
        { header: "Query Params", key: "queryParams" },
        { header: "Request Body", key: "reqBody" },
        { header: "Error Message", key: "errorMessage" },
        { header: "Error Detail", key: "errorDetail" },
        { header: "Status", key: "status" },
        { header: "Created By", key: "createdBy" },
        { header: "Updated By", key: "updatedBy" },
        { header: "Created At", key: "createdAt" },
        { header: "Updated At", key: "updatedAt" },
        { header: "Form Link Name", key: "formDetail.linkName" },
        { header: "Module Link Name", key: "moduleDetail.linkName" },
      ];

      errorHandlings.forEach((error) => {
        worksheet.addRow({
          errorHandlingId: error.errorHandlingId,
          companyName: error.company?.name || "N/A",
          userFirstName: error.userDetail?.firstName || "N/A",
          userLastName: error.userDetail?.lastName || "N/A",
          method: error.method,
          apiEndPoint: error.apiEndPoint,
          queryParams: error.queryParams,
          reqBody: JSON.stringify(error.reqBody),
          errorMessage: error.errorMessage,
          errorDetail: JSON.stringify(error.errorDetail),
          status: error.status,
          createdBy: error.createdBy || "N/A",
          updatedBy: error.updatedBy || "N/A",
          createdAt: moment(error.createdAt).format("YYYY-MM-DD HH:mm:ss"),
          updatedAt: moment(error.updatedAt).format("YYYY-MM-DD HH:mm:ss"),
          formLinkName: error.formDetail?.linkName || "N/A",
          moduleLinkName: error.moduleDetail?.linkName || "N/A",
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      await sendEmailWithAttachment(buffer, req);
    }

    return res.status(200).json({
      status: 200,
      data: Array.isArray(errorHandlings) ? errorHandlings : [],
      count: Array.isArray(errorHandlings) ? errorHandlings.length : 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
