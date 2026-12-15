const moment = require("moment/moment");
const { Company, CompanyBill, sequelize, EmailNotification, SampleTemplate, User, EmailNotificationFooter, CronSetting } = require("../config/database");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("./sendMail");
const { Op } = require("sequelize");
const { addCronNotification } = require("../controllers/notification/notificationController");

module.exports.overDueBillNotificaitonCron = async () => {
  try {
    const isCronRun = await CronSetting.findOne({
      where: {
        name: "Overdue bill send notification",
        activeStatus: true,
        isCompanyCron: false,
      },
    });
    if (isCronRun) {
      // console.log(" in if isCronRun");

      // Convert both to local date strings (format: YYYY-MM-DD)
      const localUtcDate = moment().format("YYYY-MM-DD");
      // Find all overdue bills where the payment status is false (not paid) and the due date is today
      const overdueBills = await CompanyBill.findAll({
        where: {
          status: true,
          paymentStatus: false,
          isActive: true,
          [Op.and]: [
            sequelize.where(sequelize.fn("DATE", sequelize.col("dueDate")), localUtcDate), // Compare only date part
          ],
        },
        include: [
          {
            model: Company, // Assuming you want to notify the user who created the bill
            as: "company",
            attributes: ["name", "adminEmail"], // Only select necessary fields
          },
        ],
      });
      if (overdueBills.length) {
        for (const bill of overdueBills) {
          const recipientEmail = bill?.company?.adminEmail; // Get email from the associated User
          const billDetails = {
            totalAmount: bill.totalAmount,
            dueDate: bill.dueDate,
            createdAt: bill.createdAt,
            companyId: bill.companyId,
            companyName: bill?.company?.name,
          };
          // // Send the email (hypothetical function for sending emails)
          await this.sendDocumentMail(recipientEmail, billDetails);
        }
      }
    }
    console.log("OverDue Bill Notificaiton Cron Run Successfully!");
  } catch (err) {
    console.log("Error in calculate bill generate Cron : ", err);
  }
};

module.exports.sendDocumentMail = async (email, billDetails) => {
  try {
    let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
      where: {
        isCrmManage: true,
        status: true,
      },
    });

    let company = await Company.findOne({
      where: {
        companyId: 1,
      },
    });

    const replacements = {
      company_logo: company?.logoImage,
      company_name: company?.name,
      createdAt: moment(billDetails?.createdAt).tz(company?.timeZone).format("DD-MM-YYYY"),
      dueDate: moment(billDetails?.dueDate).tz(company?.timeZone).format("DD-MM-YYYY"),
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Payment_overdue_email_crmuser",
        status: true,
        isActive: true,
        companyId: company?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Payment_overdue_email_crmuser",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;

      let user = await User.findOne({
        where: {
          companyId: 1,
          isAdmin: true,
        },
      });

      data.createdBy = data.updatedBy = user?.userId;
      data.companyId = company?.companyId;

      // const ipv4Address = getIpAddress(req);
      // data.ipAddress = ipv4Address;

      const newTemplate = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMailFromSuperAdminOrCRMManageUser(1, email, sampleData.subject, body, "", "", (isCrmManage = 1), EmailNotificaitonFooter?.dataValues?.footerBody);
    }

    const users = await User.findAll({
      where: {
        [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
        status: true,
      },
    });
    if (users?.length) {
      for (const userId of users) {
        const notificationObj = {};
        notificationObj.senderId = 1; // hoch admin
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/bill`;
        notificationObj.description = `A payment for ${billDetails?.companyName} is overdue for ${replacements.createdAt} to ${replacements.dueDate}.`;
        notificationObj.heading = "Payment Due Alert! ⏳";
        notificationObj.priorityId = 1;
        notificationObj.type = "bill";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        addCronNotification(notificationObj);
        console.log("called");
      }
    }
  } catch (error) {
    console.log("Error in calculate bill generate Cron : ", err);
  }
};
