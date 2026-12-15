const moment = require("moment/moment");
const {
  EmployeeModule,
  Company,
  CompanyModule,
  ModulePrice,
  CompanyBill,
  User,
  EmailNotification,
  SampleTemplate,
  EmailNotificationFooter,
  CompanyBillHistoryNew,
  CronSetting,
} = require("../config/database");
const { addCronNotification } = require("../controllers/notification/notificationController");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("./sendMail");
const { Op } = require("sequelize");

module.exports.calculateCompanyBill = async () => {
  try {
    const isCronRun = await CronSetting.findOne({
      where: {
        name: "Caluculate bill & generate",
        activeStatus: true,
        isCompanyCron: false,
      },
    });
    if (isCronRun) {
      const companies = await Company.findAll({
        where: { status: true, isActive: true },
      });

      // Calculate the end of the last month
      const endOfLastMonth = moment().subtract(1, "months").endOf("month");

      for (const company of companies) {
        // console.log("companyId : ", company?.companyId);

        const modulePrices = await ModulePrice.findAll({
          where: { countryId: company?.countryId },
        });

        const employeeModules = await EmployeeModule.findAll({
          where: {
            companyId: company?.companyId,
            status: true,
          },
        });
        // console.log("employeeModules : ", employeeModules);

        if (employeeModules?.length) {
          const totalAmount = await this.calculateTotalEmployeeModules(company?.companyId, employeeModules, modulePrices);
          const billGenerationDate = moment();
          const dueDate = billGenerationDate.clone().add(7, "days").format("YYYY-MM-DD");
          const billData = {
            totalAmount: totalAmount?.toFixed(2),
            companyId: company?.companyId,
            month: endOfLastMonth.format("MMM-YYYY"),
            dueDate,
          };
          // console.log("bill Data : ", billData);
          await this.createBill(billData, company);
        } else {
          // console.log(" in else");
          const companyModules = await CompanyModule.findAll({
            where: {
              companyId: company?.companyId,
              status: true,
              isFreeTrial: false,
            },
          });

          const totalAmount = await this.calculateTotalEmployeeModules(company?.companyId, companyModules, modulePrices);

          const billGenerationDate = moment();
          const dueDate = billGenerationDate.clone().add(7, "days").format("YYYY-MM-DD");

          const billData = {
            totalAmount: totalAmount?.toFixed(2),
            companyId: company?.companyId,
            month: endOfLastMonth.format("MMM-YYYY"),
            dueDate,
          };
          // console.log("bill Data : ", billData);
          await this.createBill(billData, company);
        }
      }
    }
    console.log("================ Bill generate calculate successfully ================");
  } catch (err) {
    console.log("Error in calculate bill generate Cron : ", err);
  }
};

module.exports.calculateTotalEmployeeModules = async (companyId, employeeModules, modulePrices) => {
  try {
    let totalAmount = 0;

    for (const emp of employeeModules) {
      let billHistoryData = {};
      if (!emp?.isFreeTrial) {
        const startDate = moment(emp?.startDate);
        const endDate = emp?.endDate ? moment(emp?.endDate) : null;
        const currentDate = moment();

        const billingEndDate = endDate && endDate.isBefore(currentDate) ? endDate : currentDate;

        // Calculate the end of the previous month
        const endOfLastMonth = currentDate.clone().subtract(1, "months").endOf("month");
        const startOfLastMonth = currentDate.clone().subtract(1, "months").startOf("month");

        let billingStartDate;
        if (startDate.isBefore(startOfLastMonth)) {
          billingStartDate = startOfLastMonth;
        } else {
          billingStartDate = startDate;
        }

        const adjustedEndOfLastMonth = billingEndDate.isBefore(endOfLastMonth) ? billingEndDate : endOfLastMonth;
        const diffInDays = adjustedEndOfLastMonth.diff(billingStartDate, "days") + 1;

        // Format the month in "MMM-YYYY" format
        const month = endOfLastMonth.format("MMM-YYYY");

        const daysInPreviousMonth = endOfLastMonth.daysInMonth();

        // console.log("emp : ", emp.dataValues.startDate);
        // console.log("emp : ", emp.dataValues.endDate);

        let userId = emp.userId;
        if (!userId) {
          let userAdmin = await User.findOne({
            where: { companyId: companyId, isAdmin: true },
          });
          userId = userAdmin.userId;
        }
        billHistoryData.userId = userId;
        billHistoryData.roleId = emp.roleId;
        billHistoryData.companyId = emp.companyId;
        billHistoryData.days = diffInDays;
        billHistoryData.startDate = billingStartDate;
        billHistoryData.endDate = adjustedEndOfLastMonth;
        billHistoryData.month = month;

        // console.log("diffInDays : ", diffInDays);

        const modulePriceIndex = modulePrices.findIndex((price) => price?.roleId === emp?.roleId);

        if (modulePriceIndex !== -1) {
          const perDayPrice = (modulePrices[modulePriceIndex].monthPrice / daysInPreviousMonth).toFixed(2);

          // console.log("perDayPrice : ", perDayPrice);
          // console.log("amt : ", diffInDays * perDayPrice);

          billHistoryData.totalAmount = diffInDays * perDayPrice;
          await this.createBillHistory(billHistoryData, companyId);
          totalAmount += diffInDays * perDayPrice;
        } else {
          console.log(`No price found for roleId: ${emp?.roleId}`);
        }
      }
    }

    // console.log("totalAmount : ", totalAmount);
    return totalAmount;
  } catch (err) {
    console.log("Error in calculate Total Employee Modules in bill generate cron: ", err);
  }
};

// module.exports.calculateTotalCompanyModules = async (
//   companyId,
//   companyModules,
//   modulePrices
// ) => {
//   try {
//     let totalAmount = 0;

//     companyModules.forEach((comp) => {
//       if (!comp?.isFreeTrial) {
//         const startDate = moment(comp?.startDate);
//         const endDate = comp?.endDate ? moment(comp?.endDate) : null;
//         const currentDate = moment();

//         const billingEndDate =
//           endDate && endDate.isBefore(currentDate) ? endDate : currentDate;

//         // Calculate the end of the previous month
//         const endOfLastMonth = currentDate
//           .clone()
//           .subtract(1, "months")
//           .endOf("month");
//         const startOfLastMonth = currentDate
//           .clone()
//           .subtract(1, "months")
//           .startOf("month");

//         let billingStartDate;
//         if (startDate.isBefore(startOfLastMonth)) {
//           billingStartDate = startOfLastMonth;
//         } else {
//           billingStartDate = startDate;
//         }

//         const adjustedEndOfLastMonth = billingEndDate.isBefore(endOfLastMonth)
//           ? billingEndDate
//           : endOfLastMonth;
//         const diffInDays =
//           adjustedEndOfLastMonth.diff(billingStartDate, "days") + 1;

//         const daysInPreviousMonth = endOfLastMonth.daysInMonth();

//         console.log("diffInDays : ", diffInDays);

//         const modulePriceIndex = modulePrices.findIndex(
//           (price) => price?.roleId === comp?.roleId
//         );

//         if (modulePriceIndex !== -1) {
//           const perDayPrice = (
//             modulePrices[modulePriceIndex].monthPrice / daysInPreviousMonth
//           ).toFixed(2);
//           console.log("perDayPrice : ", perDayPrice);
//           totalAmount += diffInDays * perDayPrice;
//         } else {
//           console.log(`No price found for roleId: ${comp?.roleId}`);
//         }
//       }
//     });

//     console.log("totalAmount : ", totalAmount);
//     return totalAmount;
//   } catch (err) {
//     console.log(
//       "Error in calculate Total Employee Modules in bill generate cron: ",
//       err
//     );
//   }
// };

module.exports.createBill = async (data, company) => {
  try {
    console.log("data in create Bill : ", data);

    // console.log("company in create Bill", company?.dataValues);

    if (data.totalAmount < 0) {
      data.totalAmount = 0;
    }
    let totalAmount = parseFloat(data.totalAmount);

    if (totalAmount < 0) {
      totalAmount = 0;
    }
    if (company?.countryId === 1 && company?.stateId === 1) {
      //apply CGST & SGST
      let cgstAmt = (totalAmount * 9) / 100;
      let sgstAmt = (totalAmount * 9) / 100;
      if (cgstAmt < 0) {
        cgstAmt = 0;
      }
      if (sgstAmt < 0) {
        sgstAmt = 0;
      }
      data.cgstAmt = cgstAmt.toFixed(2);
      data.sgstAmt = sgstAmt.toFixed(2);
      let payAmount = cgstAmt + sgstAmt + totalAmount;
      if (payAmount < 0) {
        payAmount = 0;
      }
      data.payAmount = payAmount.toFixed(2);
    } else {
      // apply IGST
      let igstAmt = (totalAmount * 18) / 100;
      if (igstAmt < 0) {
        igstAmt = 0;
      }
      data.igstAmt = igstAmt.toFixed(2);
      let payAmount = igstAmt + totalAmount;
      if (payAmount < 0) {
        payAmount = 0;
      }
      data.payAmount = payAmount.toFixed(2);
    }

    const newData = await CompanyBill.create(data);
    await this.updateBillHistory(newData);

    let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
      where: {
        isCrmManage: true,
        status: true,
      },
    });

    const billCreateDate = moment(newData?.createdAt).format("DD-MM-YYYY");

    let companyDetailsAdmin = await Company.findOne({
      where: {
        companyId: 1,
      },
    });

    // send mail to company admin
    const replacements = {
      admin_email: company?.adminEmail,
      create_date: billCreateDate,
      due_date: moment(data.dueDate).format("DD-MM-YYYY"),
      company_logo: companyDetailsAdmin?.logoImage,
      company_name: companyDetailsAdmin?.name,
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Bill_generate_email_crmuser",
        status: true,
        isActive: true,
        companyId: 1,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Bill_generate_email_crmuser",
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
      data.companyId = 1;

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
      await sendMailFromSuperAdminOrCRMManageUser(
        1,
        company?.adminEmail,
        sampleData.subject,
        body,
        company?.email,
        "",
        (isCrmManage = 1),
        EmailNotificaitonFooter?.dataValues?.footerBody
      );
    }

    //send system notification

    const users = await User.findAll({
      where: {
        [Op.or]: [
          { userType: "crmManageUser" },
          {
            email: company?.adminEmail,
            companyId: company?.companyId,
            isAdmin: true,
            status: true,
          },
        ],
      },
    });

    if (users?.length) {
      for (const userId of users) {
        const notificationObj = {};
        notificationObj.senderId = 1; // hoch admin
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/bill`;
        notificationObj.description = `A new bill for ${company?.name || ""} for ${billCreateDate} to ${moment(data.dueDate).format("DD-MM-YYYY")} has been generated.`;
        notificationObj.heading = "New Bill Generated! 📈";
        notificationObj.priorityId = 1;
        notificationObj.type = "bill";
        notificationObj.date = new Date();
        notificationObj.companyId = userId?.dataValues?.companyId;
        addCronNotification(notificationObj);
      }
    }

    // console.log("Bill created successfully: ", newData);
  } catch (err) {
    console.log("Error in create bill: ", err);
  }
};

module.exports.createBillHistory = async (data) => {
  try {
    // console.log("data in create Bill history", data);

    const newData = await CompanyBillHistoryNew.create(data);

    // console.log("Bill created successfully: ", newData);
  } catch (err) {
    console.log("Error in create bill: ", err);
  }
};

module.exports.updateBillHistory = async (billData) => {
  try {
    const updatedData = await CompanyBillHistoryNew.update({ companyBillId: billData?.companyBillId }, { where: { month: billData?.month, companyId: billData?.companyId } });
    return;
  } catch (err) {
    console.log("Error in create bill: ", err);
  }
};
