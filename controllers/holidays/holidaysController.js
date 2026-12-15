const { Op, Sequelize } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { Holiday, User, SampleTemplate, EmailNotification, Leave, RegularizeHolidayLeave } = require("../../config/database");
const { addNotification } = require("../notification/notificationController");
const moment = require("moment/moment");
const { addErrorHandling } = require("../../common/errorHandling");
const { sendMail, replacePlaceholders } = require("../../common/sendMail");
const { getIpAddress } = require("../../common/getIpV4Address");
const { checkUserSalaryPaidOrNot } = require("../../common/common");
const { reGenerateEmployeeSalaryAfterLeaveRegularize } = require("../../common/regenerateEmployeeSalaryAfterLeaveRegularize");

module.exports.getHolidays = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "holidayId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const status = req?.query?.status || "true";
    let year = req.query.year;

    let query = {
      companyId: req?.user?.companyId,
    };

    if (status === "true") {
      query["status"] = true;
    }
    if (status === "false") {
      query["status"] = false;
    }

    if (year) {
      query["year"] = year;
    }
    const holidays = await Holiday.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...holidays?.rows],
      count: holidays?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getHoliday = async (req, res) => {
  const holidayId = req.params.id;
  try {
    if (!holidayId) {
      return res.status(400).send({ error: "Holiday Id Not Found" });
    }
    const holiday = await Holiday.findOne({
      where: {
        holidayId: holidayId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: holiday });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.checkLeavesForHolidayDate = async (req, res) => {
  try {
    const holidayDate = req?.params?.holidayDate;
    const holidayStart = moment(holidayDate).startOf("day").format("YYYY-MM-DD HH:mm:ss");
    const holidayEnd = moment(holidayDate).endOf("day").format("YYYY-MM-DD HH:mm:ss");

    const leaveFound = await Leave.findOne({
      where: {
        [Op.and]: [
          {
            [Op.or]: [
              {
                // Check if the given date is between fromDate and toDate
                fromDate: { [Op.lte]: holidayEnd },
                toDate: { [Op.gte]: holidayStart },
              },
              // Check if the given date is exactly fromDate
              Sequelize.where(Sequelize.fn("DATE", Sequelize.col("fromDate")), holidayStart),
              // Check if the given date is exactly toDate
              Sequelize.where(Sequelize.fn("DATE", Sequelize.col("toDate")), holidayStart),
            ],
          },
          {
            [Op.or]: [{ leaveStatus: "accepted" }, { leaveStatus: "pending" }],
          },
        ],
        status: true,
      },
    });

    return res.status(200).json({ status: 200, data: leaveFound ? true : false });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createHoliday = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name && data?.date)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.year = data.date.slice(0, 4);

    const holidayDate = moment(data?.date).startOf("day").format("YYYY-MM-DD HH:mm:ss");

    const checkAlreadyExists = await Holiday.findOne({
      where: {
        status: true,
        companyId: req?.user?.companyId,
        [Op.or]: [
          Sequelize.where(Sequelize.fn("DATE", Sequelize.col("date")), holidayDate), // Ensure only the date part is compared
          { name: data?.name },
        ],
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Holiday already exists" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const newHoliday = await Holiday.create(data);

    // for send Mail to user

    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      holiday_name: newHoliday?.name,
      holiday_date: moment(newHoliday?.date).format("DD/MM/YYYY"),
    };

    let haveToSend = true;

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Holiday_Create_email",
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Holiday_Create_email",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;

      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = req?.user?.companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      const newTemplate = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    const userIds = await User.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
      },
      attributes: ["userId", "email"],
    });

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);
      if (userIds?.length) {
        for (const userId of userIds) {
          await sendMail(req?.user?.companyId, userId?.dataValues?.email, sampleData.subject, body);
        }
      }
    }

    // for notification

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = Number(userId?.dataValues?.userId);
        notificationObj.link = `/holidays`;
        notificationObj.description = `A new holiday, ${newHoliday?.name}, has been added to the calendar on  ${moment(newHoliday?.date).format("DD/MM/YYYY")}`;
        notificationObj.heading = "Holiday Announcement! 🌟";
        notificationObj.priorityId = 1;
        notificationObj.type = "holiday";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }

    const dataDate = new Date(data?.date);
    const todayDate = new Date(); // Assuming today's date without time component

    // Set time to 00:00:00 to only compare the dates (ignoring time)
    todayDate.setHours(0, 0, 0, 0);

    if (dataDate < todayDate) {
      await this.regularizedPastHolidayLeave(data?.date, req?.user?.companyId, req);
    } else {
      await this.regularizedFutureHolidayLeave(data?.date, req?.user?.companyId, req);
    }
    return res.status(200).json({ status: 200, data: newHoliday });
  } catch (error) {
    console.error("Error creating holiday:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateHoliday = async (req, res) => {
  const holidayId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name && data?.date)) {
      return res.status(400).send({ error: "All input is required" });
    }

    const holiday = await Holiday.findByPk(holidayId);
    if (!holiday) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const checkAlreadyExists = await Holiday.findOne({
      where: {
        holidayId: { [Op.ne]: holidayId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Holiday already exists" });
    }

    data.year = data.date.slice(0, 4);
    data.updatedBy = req?.user?.userId;

    const updatedHoliday = await Holiday.update(data, {
      where: {
        holidayId: holidayId,
      },
    }).then(() => {
      return Holiday.findByPk(holidayId);
    });

    const userIds = await User.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
      },
      attributes: ["userId", "email"],
    });

    // for notification

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = Number(userId?.dataValues?.userId);
        notificationObj.link = `/holidays`;
        notificationObj.description = `A ${updatedHoliday?.name}, has been updated to the calender on ${moment(updatedHoliday?.date).format("DD/MM/YYYY")}`;
        notificationObj.heading = "Holiday Announcement! 🌟";
        notificationObj.priorityId = 1;
        notificationObj.type = "holiday";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }

    return res.status(200).json({ status: 200, data: updatedHoliday });
  } catch (error) {
    console.error("Error update holiday:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteHoliday = async (req, res) => {
  const holidayId = req.params.id;
  try {
    const holiday = await Holiday.findByPk(holidayId);
    if (!holiday) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedHoliday = await Holiday.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          holidayId: holidayId,
        },
      }
    ).then(() => {
      return Holiday.findByPk(holidayId);
    });

    const userIds = await User.findAll({
      where: {
        companyId: req?.user?.companyId,
        status: true,
      },
      attributes: ["userId", "email"],
    });

    // for notification

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = Number(userId?.dataValues?.userId);
        notificationObj.link = `/holidays`;
        notificationObj.description = `A ${updatedHoliday?.name}, has been deleted to the calender on ${moment(updatedHoliday?.date).format("DD/MM/YYYY")}`;
        notificationObj.heading = "Holiday Announcement! 🌟";
        notificationObj.priorityId = 1;
        notificationObj.type = "holiday";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }
    return res.status(200).json({ status: 200, data: updatedHoliday });
  } catch (error) {
    console.error("Error delete holiday:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.regularizedPastHolidayLeave = async (holidayDate, companyId, req) => {
  try {
    // Format holidayDate to remove time component
    const holidayStart = moment(holidayDate).startOf("day").format("YYYY-MM-DD HH:mm:ss");
    const holidayEnd = moment(holidayDate).endOf("day").format("YYYY-MM-DD HH:mm:ss");

    const allLeaves = await Leave.findAll({
      where: {
        status: true,
        companyId: companyId,
        // Check if holidayDate falls between fromDate and toDate
        [Op.or]: [
          {
            // Check if the given date is between fromDate and toDate
            fromDate: { [Op.lte]: holidayEnd },
            toDate: { [Op.gte]: holidayStart },
          },

          // Check if the given date is exactly fromDate

          Sequelize.where(Sequelize.fn("DATE", Sequelize.col("fromDate")), holidayStart),

          // Check if the given date is exactly toDate
          Sequelize.where(Sequelize.fn("DATE", Sequelize.col("toDate")), holidayStart),
        ],
      },
    });

    // Loop through the leaves and calculate leaveDays based on the conditions
    for (const leave of allLeaves) {
      const recordFound = await checkUserSalaryPaidOrNot(leave?.companyId, leave?.userId, holidayDate);

      if (!recordFound) {
        let leaveDays = 1; // Default to 1 full day

        // If given date is fromDate and isSecondHalf is true
        if (moment(holidayDate).isSame(leave.fromDate, "day") && leave.isSecondHalf) {
          leaveDays = 0.5;
        }
        // If given date is toDate and isFirstHalf is true
        else if (moment(holidayDate).isSame(leave.toDate, "day") && leave.isFirstHalf) {
          leaveDays = 0.5;
        }
        // If given date is between fromDate and toDate (full day)
        else if (moment(holidayDate).isAfter(leave.fromDate, "day") && moment(holidayDate).isBefore(leave.toDate, "day")) {
          leaveDays = 1;
        }
        // If given date is fromDate or toDate, and both isFirstHalf and isSecondHalf are false
        else if ((moment(holidayDate).isSame(leave.fromDate, "day") || moment(holidayDate).isSame(leave.toDate, "day")) && !leave.isFirstHalf && !leave.isSecondHalf) {
          leaveDays = 1;
        }

        leave.isRegularizedByHoliday = true;
        await leave.save();

        if (leave?.leaveStatus === "accepted") {
          let user = await User.findOne({
            where: {
              userId: leave?.userId,
            },
          });

          // Email replacements
          const replacements = {
            company_logo: req?.user?.companyDetail?.logoImage,
            company_name: req?.user?.companyDetail?.name,
            employee_name: user?.firstName + " " + user?.lastName,
            leave_date: moment(holidayDate).format("DD/MM/YYYY"),
          };

          // Send emails to leave user
          await sendEmailNotification(
            "Leave_Regularization_Holiday", // Email template ID for SuperAdmins
            req?.user?.companyId,
            replacements,
            [{ userId: leave?.userId }], // User type conditions
            req
          );

          // Send emails to admin/hr
          await sendEmailNotification(
            "Leave_Regularization_Holiday_other", // Email template ID for SuperAdmins
            req?.user?.companyId,
            replacements,
            [{ isAdmin: true }, { isHr: true }], // User type conditions
            req
          );

          let addData = {
            userId: leave?.userId,
            companyId: companyId,
            leaveDate: holidayDate,
            totalLeaveDays: leaveDays,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };

          await RegularizeHolidayLeave.create(addData);
          await reGenerateEmployeeSalaryAfterLeaveRegularize(leave?.userId, moment(holidayDate).startOf("day"), companyId, req);
        } else if (leave?.leaveStatus === "pending") {
          let addData = {
            userId: leave?.userId,
            companyId: companyId,
            leaveDate: holidayDate,
            totalLeaveDays: leaveDays,
            leaveId: leave?.leaveId,
            isLeaveAccepted: false,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };

          await RegularizeHolidayLeave.create(addData);
        }
      }
    }
    return;
  } catch (error) {
    console.error("Error regularized past holiday leave:", error);
    let newErr = addErrorHandling(req, error); // Assuming addErrorHandling is defined elsewhere
  }
};

module.exports.regularizedFutureHolidayLeave = async (holidayDate, companyId, req) => {
  try {
    // Format holidayDate to remove time component
    const holidayStart = moment(holidayDate).startOf("day").format("YYYY-MM-DD HH:mm:ss");

    const allLeaves = await Leave.findAll({
      where: {
        status: true,
        companyId: companyId,
        // Check if holidayDate falls between fromDate and toDate
        [Op.or]: [Sequelize.where(Sequelize.fn("DATE", Sequelize.col("fromDate")), holidayStart), Sequelize.where(Sequelize.fn("DATE", Sequelize.col("toDate")), holidayStart)],
      },
      logging: true,
    });

    // Loop through the leaves and calculate leaveDays based on the conditions
    for (const leave of allLeaves) {
      const recordFound = await checkUserSalaryPaidOrNot(leave?.companyId, leave?.userId, holidayDate);

      if (!recordFound) {
        let leaveDays = 1; // Default to 1 full day

        // If given date is fromDate and isSecondHalf is true
        if (moment(holidayDate).isSame(leave.fromDate, "day") && leave.isSecondHalf) {
          leaveDays = 0.5;
        }
        // If given date is toDate and isFirstHalf is true
        else if (moment(holidayDate).isSame(leave.toDate, "day") && leave.isFirstHalf) {
          leaveDays = 0.5;
        }

        // If given date is fromDate or toDate, and both isFirstHalf and isSecondHalf are false
        else if ((moment(holidayDate).isSame(leave.fromDate, "day") || moment(holidayDate).isSame(leave.toDate, "day")) && !leave.isFirstHalf && !leave.isSecondHalf) {
          leaveDays = 1;
        }

        leave.isRegularizedByHoliday = true;
        await leave.save();

        if (leave?.leaveStatus === "accepted") {
          let user = await User.findOne({
            where: {
              userId: leave?.userId,
            },
          });

          // Email replacements
          const replacements = {
            company_logo: req?.user?.companyDetail?.logoImage,
            company_name: req?.user?.companyDetail?.name,
            employee_name: user?.firstName + " " + user?.lastName,
            leave_date: moment(holidayDate).format("DD/MM/YYYY"),
          };

          // Send emails to leave user
          await sendEmailNotification(
            "Leave_Regularization_Holiday", // Email template ID for SuperAdmins
            req?.user?.companyId,
            replacements,
            [{ userId: leave?.userId }], // User type conditions
            req
          );

          // Send emails to admin/hr
          await sendEmailNotification(
            "Leave_Regularization_Holiday_other", // Email template ID for SuperAdmins
            req?.user?.companyId,
            replacements,
            [{ isAdmin: true }, { isHr: true }], // User type conditions
            req
          );

          let addData = {
            userId: leave?.userId,
            companyId: companyId,
            leaveDate: holidayDate,
            totalLeaveDays: leaveDays,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };

          await RegularizeHolidayLeave.create(addData);
          await reGenerateEmployeeSalaryAfterLeaveRegularize(leave?.userId, moment(holidayDate).startOf("day"), companyId, req);
        } else if (leave?.leaveStatus === "pending") {
          let addData = {
            userId: leave?.userId,
            companyId: companyId,
            leaveDate: holidayDate,
            totalLeaveDays: leaveDays,
            leaveId: leave?.leaveId,
            isLeaveAccepted: false,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };

          await RegularizeHolidayLeave.create(addData);
        }
      }
    }

    return;
  } catch (error) {
    console.error("Error regularized future holiday leave:", error);
    let newErr = addErrorHandling(req, error); // Assuming addErrorHandling is defined elsewhere
  }
};

const sendEmailNotification = async (emailNotificationId, companyId, replacements, userTypeConditions, req) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId,
        status: true,
        isActive: true,
        companyId,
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
          companyId, // Ensure the companyId is filtered
          [Op.or]: userTypeConditions, // User conditions (isSuperAdmin, isAdmin, etc.)
        },
        attributes: ["email"],
      });

      // Extract emails and send the email notifications
      const emails = userDetails.map((user) => user.email);
      for (let email of emails) {
        console.log(email, "email");
        await sendMail(req?.user?.companyId, email, sampleData.subject, body);
      }
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

module.exports.updateHolidayStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Holidays Status is required/invalid" });
    }

    let holidaysIds = req.body.holidaysIds;
    const updatedData = await Holiday.update(
      { status: status, updatedBy: req?.user?.userId },
      {
        where: {
          holidayId: holidaysIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update status Holidays:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
