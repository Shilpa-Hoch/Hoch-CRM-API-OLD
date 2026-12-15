const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const {
  CompanyBill,
  Company,
  Country,
  FormMaster,
  User,
  Order,
  EmailNotification,
  SampleTemplate,
  EmailNotificationFooter,
  CompanyBillHistoryNew,
} = require("../../config/database");
const moment = require("moment/moment");
const { addErrorHandling } = require("../../common/errorHandling");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");
const { getIpAddress } = require("../../common/getIpV4Address");
const crypto = require("crypto");

module.exports.getCompanyBills = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "companyBillId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const paymentStatus = req?.query?.paymentStatus;

    const companyId = req?.query?.companyId;
    const authUser = req?.user;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    let query = {
      status: true,
    };
    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    if (!authUser?.isSuperAdmin) {
      query["companyId"] = authUser?.companyId;
    } else if (companyId) {
      query["companyId"] = companyId;
    }

    if (paymentStatus?.toString() === "true") {
      query["paymentStatus"] = true;
    } else if (paymentStatus?.toString() === "false") {
      query["paymentStatus"] = false;
    }

    const companyBills = await CompanyBill.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Order,
          as: "orderDetails",
          attributes: ["orderId", "payAmount", "payDate", "paymentStatus"],
        },
        {
          model: Company,
          as: "company",
          attributes: ["name", "countryId", "address", "logoImage", "email", "mobileNo", "panNo", "gstNo"],
          include: [
            {
              model: Country,
              as: "countryDetail",
              attributes: ["name", "currencySymbol", "currencyName"],
            },
          ],
        },
        {
          model: CompanyBillHistoryNew,
          as: "companyBillHistoriesNew",
          include: [
            {
              model: FormMaster,
              as: "moduleDetail",
              attributes: ["linkName", "roleId"],
            },
            {
              model: User,
              as: "userDetail",
              attributes: ["userId", "firstName", "lastName"],
            },
          ],
          required: false,
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...companyBills?.rows],
      count: companyBills?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCompanyBillHistories = async (req, res) => {
  const companyBillId = req?.params?.id;
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "companyBillHistoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const roleId = req?.query?.roleId;
    const userId = req?.query?.userId;

    let query = {
      status: true,
      companyBillId: companyBillId,
    };

    if (roleId) {
      query["roleId"] = roleId;
    }

    if (userId) {
      query["userId"] = userId;
    }

    const companyBills = await CompanyBillHistoryNew.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name", "countryId"],
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
        },
        {
          model: User,
          as: "userDetail",
          attributes: ["userId", "firstName", "lastName"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...companyBills?.rows],
      count: companyBills?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCompanyBill = async (req, res) => {
  const companyBillId = req.params.id;
  const data = req.body;
  try {
    const bill = await CompanyBill.findByPk(companyBillId);
    if (!bill) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    if (data.paymentStatus.toString() === "true") {
      data.paymentDate = new Date();
      let company = await Company.findByPk(bill.companyId);

      if (company?.isPlanActive?.toString() === "false") {
        await Company.update(
          { isPlanActive: true },
          {
            where: {
              companyId: bill.companyId,
              status: true,
              isPlanActive: false,
            },
          }
        );
        const sessionId = crypto.randomBytes(16).toString("hex");

        await User.update({ currentSession: sessionId }, { where: { companyId: bill.companyId, status: true, isAdmin: false } });
      }
    }

    data.updatedBy = req?.user?.userId;

    const updatedCategory = await CompanyBill.update(data, {
      where: {
        companyBillId: companyBillId,
      },
    }).then(() => {
      return CompanyBill.findByPk(companyBillId);
    });

    if (updatedCategory?.paymentStatus) {
      const CompanyBillData = await Company.findOne({
        where: { companyId: updatedCategory?.companyId },
        attributes: ["name"],
      });

      const CompanyAdmin = await Company.findOne({
        where: { companyId: 1 },
        attributes: ["companyId", "name", "logoImage"],
      });

      let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
        where: {
          isCrmManage: true,
          status: true,
        },
      });

      // Email replacements
      const payment_received_CA_replacements = {
        company_logo: CompanyAdmin?.dataValues?.logoImage,
        company_name: CompanyBillData?.dataValues?.name,
        totalAmount: updatedCategory?.totalAmount,
        payment_date: moment(updatedCategory?.paymentDate).format("YYYY-MM-DD"),
        companyBillId: updatedCategory?.companyBillId,
        month: updatedCategory?.month ? updatedCategory?.month : "",
      };

      // Email replacements
      const payment_received_SA_replacements = {
        company_logo: CompanyAdmin?.dataValues?.logoImage,
        company_name: CompanyBillData?.dataValues?.name,
        totalAmount: updatedCategory?.totalAmount,
        payment_date: moment(updatedCategory?.paymentDate).format("YYYY-MM-DD"),
        companyBillId: updatedCategory?.companyBillId,
        month: updatedCategory?.month ? updatedCategory?.month : "",
        receiptDate: moment().format("YYYY-MM-DD"),
      };

      // Send emails to company admin
      await sendEmailNotificationForBillReceived(
        "payment_received_CA_crmuser", // Email template ID for company admin
        CompanyAdmin?.dataValues?.companyId,
        payment_received_CA_replacements,
        [{ isAdmin: true }], // User type conditions
        updatedCategory?.companyId,
        req,
        EmailNotificaitonFooter?.footerBody
      );

      // Send emails to company superadmin and crm user
      await sendEmailNotificationForBillReceived(
        "payment_received_SA_crmuser", // Email template ID for company admin
        CompanyAdmin?.dataValues?.companyId,
        payment_received_SA_replacements,
        [{ isSuperAdmin: true }, { userType: "crmManageUser" }], // User type conditions
        CompanyAdmin?.dataValues?.companyId,
        req,
        EmailNotificaitonFooter?.footerBody
      );
    }
    return res.status(200).json({ status: 200, data: updatedCategory });
  } catch (error) {
    console.error("Error update CompanyBill:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendEmailNotificationForBillReceived = async (emailNotificationId, companyId, replacements, userTypeConditions, userCompany, req, footerBody) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId,
        status: true,
        companyId: companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId,
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template
      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      sampleData = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);

      // Find users based on conditions like isSuperAdmin, isAdmin, etc.
      const userDetails = await User.findAll({
        where: {
          companyId: userCompany, // Ensure the companyId is filtered
          [Op.or]: userTypeConditions, // User conditions (isSuperAdmin, isAdmin, etc.)
        },
        attributes: ["email"],
      });

      // Extract emails and send the email notifications
      const emails = userDetails.map((user) => user.email);
      console.log(emails, "emails");
      for (const email of emails) {
        await sendMailFromSuperAdminOrCRMManageUser(req?.user?.companyId, email, sampleData.subject, body, "", "", (isCrmManage = 1), footerBody);
      }
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

module.exports.checkPaymentStatusUniqueId = async (req, res) => {
  const updatePaymentStatusUniqueId = req.params.updatePaymentStatusUniqueId;
  try {
    const checkAlreadyExists = await CompanyBill.findOne({
      where: {
        updatePaymentStatusUniqueId: updatePaymentStatusUniqueId,
        status: true,
        isActive: true,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Payment Status UniqueId already exists" });
    }
    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error check Payment Status UniqueId :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
