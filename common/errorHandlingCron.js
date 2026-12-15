const { Op } = require("sequelize");
const moment = require("moment");
const { ErrorHandling, Company, FormMaster, User, EmailNotification, SampleTemplate, EmailNotificationFooter } = require("../config/database");
const ExcelJS = require("exceljs");
const nodemailer = require("nodemailer");
const { getIpAddress } = require("./getIpV4Address");
const { replacePlaceholders } = require("./sendMail");

module.exports.errorHandling = async () => {
  try {
    // Calculate the last 24 hours
    const last24HoursStart = moment().subtract(24, "hours").toDate();
    const currentTime = moment().toDate();

    // Query the database for errorList within the last 24 hours
    const errorList = await ErrorHandling.findAll({
      where: {
        createdAt: {
          [Op.between]: [last24HoursStart, currentTime], // Filter errorList created in the last 24 hours
        },
      },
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
      order: [["createdAt", "DESC"]], // Sort errorList by the most recent first
      raw: true,
    });

    // Print the fetched errorList
    if (errorList.length > 0) {
      console.log("Errors from the last 24 hours:", errorList);
      // Create Excel workbook
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Errors");

      // Add headers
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

      // Populate rows
      errorList.forEach((error) => {
        worksheet.addRow({
          errorHandlingId: error.errorHandlingId,
          companyName: error["company.name"] || "N/A", // Flattened key access
          userFirstName: error["userDetail.firstName"] || "N/A", // Flattened key access
          userLastName: error["userDetail.lastName"] || "N/A", // Flattened key access
          method: error.method,
          apiEndPoint: error.apiEndPoint,
          queryParams: error.queryParams,
          reqBody: JSON.stringify(error.reqBody), // Converting object to string
          errorMessage: error.errorMessage,
          errorDetail: JSON.stringify(error.errorDetail), // Convert error detail to string
          status: error.status,
          createdBy: error.createdBy || "N/A",
          updatedBy: error.updatedBy || "N/A",
          createdAt: moment(error.createdAt).format("YYYY-MM-DD HH:mm:ss"),
          updatedAt: moment(error.updatedAt).format("YYYY-MM-DD HH:mm:ss"),
          formLinkName: error["formDetail.linkName"] || "N/A",
          moduleLinkName: error["moduleDetail.linkName"] || "N/A",
        });
      });

      // Generate Excel buffer
      const buffer = await workbook.xlsx.writeBuffer();

      // Send the Excel report via email
      await this.sendEmailWithAttachment(buffer);
    } else {
      console.log("No errorList found in the last 24 hours.", errorList, "");
    }

    console.log("Error handling Cron run successfully.");
  } catch (error) {
    console.error("Error during leave processing:", error);
  }
};

module.exports.sendEmailWithAttachment = async (buffer, req) => {
  try {
    let companyId = req?.query?.companyId;
    let parentId = req?.query?.parentId;
    let roleId = req?.query?.roleId;
    let userId = req?.query?.userId;
    let search = req?.query?.search;
    let fromDate = req?.query?.fromDate;
    let toDate = req?.query?.toDate;

    let companyName = "";
    let parentModuleName = "";
    let subModuleName = "";
    let userName = "";

    if (companyId) {
      let company = await Company.findOne({
        where: { companyId: companyId },
      });
      if (company) {
        companyName = company?.name;
      }
    }
    if (parentId) {
      // Fetch module linkName
      const ParentModule = await FormMaster.findOne({
        where: { roleId: parentId },
        attributes: ["linkName"],
      });
      if (ParentModule) {
        parentModuleName = ParentModule?.linkName;
      }
    }
    if (roleId) {
      // Fetch module linkName
      const SubModule = await FormMaster.findOne({
        where: { roleId: roleId },
        attributes: ["linkName"],
      });
      if (SubModule) {
        subModuleName = SubModule?.linkName;
      }
    }
    if (userId) {
      let user = await User.findOne({
        where: { userId: userId },
        attributes: ["firstName", "lastName"],
      });
      if (user) {
        userName = `${user.firstName} ${user.lastName}`;
      }
    }

    let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
      where: {
        isCrmManage: true,
        status: true,
      },
    });

    const companyLogo = await Company.findOne({
      where: {
        companyId: 1,
      },
    });

    let replacements = {
      company_logo: companyLogo?.logoImage,
      filter_company_name: companyName,
      filter_module_name: parentModuleName,
      filter_form_name: subModuleName,
      filter_user_name: userName,
      filter_search: search ? search : "",
      filter_startDate: fromDate ? moment(fromDate).format("DD/MM/YYYY") : "",
      filter_endDate: toDate ? moment(toDate).format("DD/MM/YYYY") : "",
      footer: EmailNotificaitonFooter?.dataValues?.footerBody,
    };

    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Error_Handling_Export_crmuser",
        status: true,
        isActive: true,
        companyId: 1,
      },
    });

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Error_Handling_Export_crmuser",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template
      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = 1;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      sampleData = await EmailNotification.create(data);
    }

    // Replace placeholders in the email body with actual values
    const body = replacePlaceholders(sampleData.body, replacements);

    if (process.env.SEND_MAIL && process.env.SEND_MAIL_PASSWORD) {
      let mailData = {
        from: process.env.SEND_MAIL,
        to: "nitinmaster84@gmail.com", // list of receivers
        subject: sampleData?.subject,
        html: body,
        attachments: [
          {
            filename: "Error_Report.xlsx",
            content: buffer,
            contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          },
        ],
      };

      const transporter = nodemailer.createTransport({
        port: process.env.SEND_MAIL_PORT, // true for 465, false for other ports
        host: process.env.SEND_MAIL_HOST,
        auth: {
          user: process.env.SEND_MAIL,
          pass: process.env.SEND_MAIL_PASSWORD,
        },
        secure: true,
      });
      transporter.sendMail(mailData, async (error, info) => {
        if (error) {
          console.log(error);
        }
      });
    } else {
      return "Email credentials not found";
    }
  } catch (error) {
    console.log(error, "error");
  }
};
