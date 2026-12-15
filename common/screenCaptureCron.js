const { Op } = require("sequelize");
const { Company, User, Attendance, ScreenCapture, EmailNotification, SampleTemplate, EmployeeWorkDetail, CronSetting, CronHistory } = require("../config/database");
const moment = require("moment/moment");
const { replacePlaceholders, sendMail } = require("./sendMail");
const { addCronErrorHandling } = require("./errorHandling");
const { addSCCronHistory } = require("./addCronHistory");

module.exports.screenCaptureCron = async () => {
  try {
    const pendingCompanyIds = await CronHistory.findAll({
      attributes: ["companyId"],
      where: {
        cronName: "Screen capture notification",
        cronStatus: "pending",
      },
      raw: true,
    });

    const excludedCompanyIds = pendingCompanyIds.map((ch) => ch.companyId);
    let companies = await Company.findAll({
      where: {
        status: true,
        isActive: true,
        companyId: {
          [Op.notIn]: excludedCompanyIds, // Using extracted company IDs
        },
      },
      include: [
        {
          required: false,
          model: CronSetting,
          as: "cronSettings",
          attributes: ["name", "companyId", "activeStatus"],
          where: {
            name: "Screen capture notification",
            activeStatus: true,
          },
        },
      ],
    });

    for (const company of companies) {
      // console.log("company : ", company?.companyId);
      const isCronRun = company.cronSettings.find((val) => val.name === "Screen capture notification" && val.activeStatus === true);
      if (isCronRun) {
        runSCCron(company);
      }
    }
  } catch (err) {
    console.log("Screen capture cron: ", err);
    // let newErr = addCronErrorHandling(
    //   companyId,
    //   "Screen capture notification",
    //   err
    // );
  }
};

const runSCCron = async (company) => {
  let startTime = new Date();
  let cronHistoryDetail = null;
  try {
    // console.log("companyId : ", company?.companyId);
    cronHistoryDetail = await addSCCronHistory(company?.companyId, "Screen capture notification", startTime, new Date(), "pending");

    let employeeList = await User.findAll({
      where: {
        status: true,
        isAdmin: false,
        companyId: company?.companyId,
      },
    });
    if (company?.isSendAdminSCNotification) {
      for (const employee of employeeList) {
        const currentDate = moment().format("YYYY-MM-DD");
        const attendances = await Attendance.findAll({
          where: {
            status: true,
            userId: employee?.userId,
            createdAt: {
              [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
              [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
            },
            companyId: company?.companyId,
          },
          order: [["createdAt", "ASC"]],
        });
        if (attendances.length > 0) {
          if (attendances[0].loginTime && !attendances[attendances.length - 1].logoutTime) {
            let screenCaptureList = await ScreenCapture.findAll({
              where: {
                userId: employee?.userId,
                status: true,
                createdAt: {
                  [Op.gte]: currentDate,
                  [Op.lt]: moment(currentDate).add(1, "days").toDate(),
                },
                companyId: company?.companyId,
              },
              order: [["createdAt", "DESC"]],
            });
            if (screenCaptureList.length > 0) {
              const lastScreenCapture = screenCaptureList[0];
              const lastCaptureTime = moment(lastScreenCapture.createdAt);
              const currentTime = moment();
              const diffInMinutes = currentTime.diff(lastCaptureTime, "minutes");
              let totalMinites = company?.adminAlertTimeInHr * 60 + company?.adminAlertTimeInMin;
              // Check if the last screen capture exceeds the company's admin alert time
              if (diffInMinutes > totalMinites) {
                // Trigger email notification to the admin
                const logoutTime = await checkUserLogoutTime(employee?.userId, currentDate);
                if (logoutTime > currentTime) {
                  let replacements = {
                    employee_name: employee?.firstName + " " + employee?.lastName,
                    createdAt: moment(lastScreenCapture.createdAt).tz(company?.timeZone).format("DD/MM/YYYY HH:mm:ss"),
                    company_name: company?.name,
                    company_logo: company?.logoImage,
                  };
                  await sendAdminNotification("screen_caputure_SA", company, company?.adminEmail, replacements, diffInMinutes);
                }
              }
            }
          }
        }
      }
    }
    if (company?.isSendEmployeeSCNotification) {
      for (const employee of employeeList) {
        const currentDate = moment().format("YYYY-MM-DD");
        const attendances = await Attendance.findAll({
          where: {
            status: true,
            userId: employee?.userId,
            createdAt: {
              [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
              [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
            },
            companyId: company?.companyId,
          },
          order: [["createdAt", "ASC"]],
        });
        if (attendances.length > 0) {
          if (attendances[0].loginTime && !attendances[attendances.length - 1].logoutTime) {
            let screenCaptureList = await ScreenCapture.findAll({
              where: {
                userId: employee?.userId,
                status: true,
                createdAt: {
                  [Op.gte]: currentDate,
                  [Op.lt]: moment(currentDate).add(1, "days").toDate(),
                },
                companyId: company?.companyId,
              },
              order: [["createdAt", "DESC"]],
            });
            if (screenCaptureList.length > 0) {
              const lastScreenCapture = screenCaptureList[0];
              const lastCaptureTime = moment(lastScreenCapture.createdAt);
              const currentTime = moment();
              const diffInMinutes = currentTime.diff(lastCaptureTime, "minutes");
              let totalMinites = company?.empAlertTimeInHr * 60 + company?.empAlertTimeInMin;
              // Check if the last screen capture exceeds the company's admin alert time
              if (diffInMinutes > totalMinites) {
                const logoutTime = await checkUserLogoutTime(employee?.userId, currentDate);
                if (logoutTime > currentTime) {
                  let replacements = {
                    company_name: company?.name,
                    company_logo: company?.logoImage,
                  };
                  await sendAdminNotification("Screen_capture_EN", company, employee?.email, replacements, totalMinites);
                }
              }
            }
          }
        }
      }
    }
    let data = {
      endTime: new Date(),
      cronStatus: "success",
    };
    await CronHistory.update(data, {
      where: { cronHistoryId: cronHistoryDetail?.cronHistoryId },
    });
    // addSCCronHistory(
    //   company?.companyId,
    //   "Screen capture notification",
    //   startTime,
    //   new Date(),
    //   "success"
    // );
  } catch (error) {
    console.log("Screen capture check User Logout Time: ", error);
    let newErr = addCronErrorHandling(company?.companyId, "Screen capture notification", error);
    let data = {
      endTime: new Date(),
      cronStatus: "fail",
    };

    await CronHistory.update(data, {
      where: { cronHistoryId: cronHistoryDetail?.cronHistoryId },
    });
    // addSCCronHistory(
    //   company?.companyId,
    //   "Screen capture notification",
    //   startTime,
    //   new Date(),
    //   "fail",
    //   error
    // );
  }
};

// Placeholder for the email notification function
const sendAdminNotification = async (emailNotificationId, company, to, replacements, totalMinites = null) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: emailNotificationId,
        status: true,
        isActive: true,
        companyId: company?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: emailNotificationId,
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let user = await User.findOne({
        where: {
          companyId: company?.companyId,
          isAdmin: true,
        },
      });

      // Clone and create a company-specific template
      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;
      data.createdBy = data.updatedBy = user?.userId;
      data.companyId = company?.companyId;

      sampleData = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);

      await sendMail(company?.companyId, to, sampleData.subject, body);
    }
  } catch (error) {
    console.error(`Error sending  email:`, error);
  }
};

const checkUserLogoutTime = async (userId, currentDate) => {
  try {
    const attendance = await Attendance.findOne({
      where: {
        userId: userId,
        loginTime: {
          [Op.gte]: currentDate,
          [Op.lt]: moment(currentDate).add(1, "days").toDate(),
        },
        logoutTime: null,
      },
    });

    let employeeWorkDetails = await EmployeeWorkDetail.findOne({
      where: {
        userId: userId,
      },
    });

    if (attendance) {
      const firstLoginAttendence = await Attendance.findOne({
        where: {
          status: true,
          userId: userId,
          createdAt: {
            [Op.gte]: currentDate,
            [Op.lt]: moment(currentDate).add(1, "days").toDate(),
          },
        },
        order: [["createdAt", "ASC"]],
      });

      const date = moment(firstLoginAttendence?.loginTime);

      const [hours, minutes] = employeeWorkDetails?.workingHr.split(":");
      date.add(hours, "hours").add(minutes, "minutes");
      return date;
      // attendance.logoutTime = date.toISOString();
    }
  } catch (error) {
    console.log("Screen capture check User Logout Time: ", error);
  }
};
