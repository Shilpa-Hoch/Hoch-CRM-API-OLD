const { Order, CompanyBill, User, Company, Country, EmailNotification, SampleTemplate, EmailNotificationFooter } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { createPaymentOrder, checkStatus } = require("../../common/paymentGateway");
const { v4: uuidv4 } = require("uuid");
const moment = require("moment");

const SERVER_URL = process.env.SERVER_URL;
const REDIRECT_URL = process.env.REDIRECT_URL;
const MERCHANT_ID = process.env.MERCHANT_ID;
const APP_URL = process.env.APP_URL;
const crypto = require("crypto");
const { getIpAddress } = require("../../common/getIpV4Address");
const { replacePlaceholders, sendMail, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");

module.exports.getOrders = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;
    const authUser = req?.user;

    const sort = req?.query?.sortedColumn || "orderId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const companyId = req?.query?.companyId;

    let query = {
      status: true,
    };
    const date = new Date(req?.query?.date) || new Date();

    query["payDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (!authUser?.isSuperAdmin && authUser?.isAdmin) {
      query["companyId"] = req?.user?.companyId;
    }

    if (companyId) {
      query["companyId"] = companyId;
    }

    const orders = await Order.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetails",
          attributes: ["firstName", "lastName", "userId"],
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
      ],
      order: [[sort, sortOrder]], // Sorting logic
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: orders?.rows,
      count: orders?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// module.exports.getOrder = async (req, res) => {
//   const orderId = req.params.id;
//   try {
//     if (!orderId) {
//       return res.status(400).send({ error: "Order Id Not Found" });
//     }
//     const order = await Order.findOne({
//       where: {
//         orderId: orderId,
//         status: true,
//       },
//       include: [
//         {
//           model: User,
//           as: "userDetail",
//           attributes: ["firstName", "lastName"],
//         },
//       ],
//     });
//     return res.status(200).json({ status: 200, data: order });
//   } catch (error) {
//     console.error(error);
//     let newErr = addErrorHandling(req, error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

module.exports.createOrder = async (req, res) => {
  try {
    const companyBillId = req?.body?.companyBillId;
    const transactionId = uuidv4();

    const authUser = req?.user;
    const redirectUrl = SERVER_URL + REDIRECT_URL;

    const companyBill = await CompanyBill.findByPk(companyBillId);

    //payment
    if (parseFloat(companyBill?.payAmount) > 0) {
      const amountInMinorUnits = Math.round(
        (Number(companyBill?.payAmount) + Number.EPSILON) * 100
      );
      const paymentPayload = {
        merchantId: MERCHANT_ID,
        merchantUserId: authUser.userId,
        amount: amountInMinorUnits,
        // amount: 1 * 100,
        merchantTransactionId: transactionId,
        redirectUrl: `${redirectUrl}/?id=${transactionId}`,
        callbackUrl: APP_URL + "/bill",
        redirectMode: "POST",
        paymentInstrument: {
          type: "PAY_PAGE",
        },
      };

      let createData = {
        userId: authUser.userId,
        companyId: companyBill?.companyId,
        transactionId: transactionId,
        payAmount: companyBill?.payAmount,
        companyBillId: companyBillId,
        requestData: paymentPayload,
        paymentStatus: "pending",
        payDate: new Date(),
        createdBy: authUser.userId,
        updatedBy: authUser.userId,
      };

      const orderRes = await createPaymentOrder(paymentPayload);

      console.log("orderRes : ", orderRes);
      if (orderRes) {
        const createdData = await Order.create(createData);
        const updateOrder = await Order.update(
          {
            responseData: orderRes?.data,
            paymentStatus: orderRes?.data?.code,
            updatedBy: req?.user?.userId,
          },
          {
            where: {
              transactionId: orderRes?.data?.data?.merchantTransactionId,
              status: true,
            },
          }
        );
      }
      return res.status(200).json({ status: 200, data: orderRes?.data });
    } else {
      return res.status(200).json({
        status: 400,
        message: "amount must be greater than or equal to 1.",
      });
    }
  } catch (error) {
    console.error("Error create order:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.checkOrderStatus = async (req, res) => {
  try {
    const transactionId = req.query.id;

    const checkedStatus = await checkStatus(transactionId);
    const orderDetail = await Order.findOne({
      where: { transactionId: transactionId },
    });

    orderDetail.updatedBy = req?.user?.userId;
    orderDetail.paymentStatus = checkedStatus.statusCode;
    await orderDetail.save();
    if (checkedStatus.statusCode === "PAYMENT_SUCCESS") {
      const updateBill = await CompanyBill.update(
        {
          paymentStatus: true,
          paymentDate: new Date(),
          updatedBy: req?.user?.userId,
        },
        {
          where: {
            companyBillId: orderDetail?.companyBillId,
            status: true,
          },
        }
      );

      let company = await Company.findByPk(orderDetail.companyId);

      // for email send start here

      let findRecordUpdatedBill = await CompanyBill.findOne({
        where: {
          companyBillId: orderDetail?.companyBillId,
          status: true,
        },
      });

      const CompanyBillData = await Company.findOne({
        where: { companyId: findRecordUpdatedBill?.companyId },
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
        totalAmount: findRecordUpdatedBill?.totalAmount,
        payment_date: moment(findRecordUpdatedBill?.paymentDate).format("YYYY-MM-DD"),
        companyBillId: findRecordUpdatedBill?.companyBillId,
        month: findRecordUpdatedBill?.month ? findRecordUpdatedBill?.month : "",
      };

      // Email replacements
      const payment_received_SA_replacements = {
        company_logo: CompanyAdmin?.dataValues?.logoImage,
        company_name: CompanyBillData?.dataValues?.name,
        totalAmount: findRecordUpdatedBill?.totalAmount,
        payment_date: moment(findRecordUpdatedBill?.paymentDate).format("YYYY-MM-DD"),
        companyBillId: findRecordUpdatedBill?.companyBillId,
        month: findRecordUpdatedBill?.month ? findRecordUpdatedBill?.month : "",
        receiptDate: moment().format("YYYY-MM-DD"),
      };

      // Send emails to company admin
      await sendEmailNotificationForBillReceived(
        "payment_received_CA_crmuser", // Email template ID for company admin
        CompanyAdmin?.dataValues?.companyId,
        payment_received_CA_replacements,
        [{ isAdmin: true }], // User type conditions
        findRecordUpdatedBill?.companyId,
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

      // for email send start end

      if (company?.isPlanActive?.toString() === "false") {
        await Company.update(
          { isPlanActive: true },
          {
            where: {
              companyId: company.companyId,
              status: true,
              isPlanActive: false,
            },
          }
        );
        const sessionId = crypto.randomBytes(16).toString("hex");

        await User.update(
          { currentSession: sessionId },
          {
            where: {
              companyId: company.companyId,
              status: true,
              isAdmin: false,
            },
          }
        );
      }
    }
    return res.redirect(checkedStatus.url);
  } catch (error) {
    console.error("Error check order status:", error);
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
