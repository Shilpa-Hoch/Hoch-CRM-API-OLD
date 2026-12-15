const { Op, Sequelize } = require("sequelize");
const moment = require("moment");
const { Attendance, NonWorkingDay, Holiday, Company, User, sequelize, Leave, Employee, CronSetting } = require("../config/database");
const { addCronErrorHandling } = require("./errorHandling");
const { addCronHistory } = require("./addCronHistory");

module.exports.addAbsentLeaveCron = async (companyId, cronName, cronRunDate) => {
  let startTime = new Date();

  try {
    const companies = await Company.findAll({
      where: { companyId: companyId, status: true, isActive: true },
      include: [
        {
          required: false,
          model: CronSetting,
          as: "cronSettings",
          attributes: ["name", "companyId", "activeStatus"],
          where: {
            name: "Add absent leave",
            activeStatus: true,
          },
        },
      ],
    });

    let yesterdayStart = moment().subtract(1, "days").startOf("day").toDate(); // Start of the previous day
    let yesterdayEnd = moment().subtract(1, "days").endOf("day").toDate(); // End of the previous day

    if (cronRunDate) {
      yesterdayStart = moment(cronRunDate).subtract(1, "days").startOf("day").toDate(); // Start of the previous day
      yesterdayEnd = moment(cronRunDate).subtract(1, "days").endOf("day").toDate(); // End of the previous day
    }

    for (const company of companies) {
      const isCronRun = company.cronSettings.find((val) => val.name === "Add absent leave" && val.activeStatus === true);
      if (isCronRun) {
        // console.log(" in if  Add absent leave", company?.companyId);
        // Find users for each company
        const users = await User.findAll({
          where: {
            companyId: company.companyId,
            status: true,
            isAdmin: false,
          },
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["resignationDate"],
            },
          ], // Filter active users in the company
        });
        // Fetch non-working days and holidays for the company
        const nonWorkingDays = await NonWorkingDay.findAll({
          where: {
            status: true,
            companyId: company.companyId,
            date: {
              [Op.gte]: yesterdayStart,
              [Op.lte]: yesterdayEnd,
            },
          },
          attributes: ["date"],
          raw: true,
        });
        const holidays = await Holiday.findAll({
          where: {
            status: true,
            companyId: company.companyId,
            date: {
              [Op.gte]: yesterdayStart,
              [Op.lte]: yesterdayEnd,
            },
          },
          attributes: ["date"],
          raw: true,
        });
        // Combine non-working days and holidays
        const nonWorkingDates = [...nonWorkingDays, ...holidays].map((day) => day.date);
        for (const user of users) {
          const today = new Date();
          const resignationDate = new Date(user?.employeeData?.resignationDate);
          if (
            resignationDate instanceof Date &&
            !isNaN(resignationDate) &&
            resignationDate.getUTCFullYear() === today.getUTCFullYear() &&
            resignationDate.getUTCMonth() === today.getUTCMonth() &&
            resignationDate.getUTCDate() === today.getUTCDate()
          ) {
            await this.inActiveUser(company?.companyId, user?.userId);
          }
          // else {
          // Skip processing if yesterday was a holiday or non-working day
          if (nonWorkingDates.length > 0) {
            // console.log(
            //   `Skipping user ${user.userId} due to a non-working day or holiday on ${yesterdayStart}`
            // );
            continue;
          }
          const allLeaves = await Leave.findAll({
            where: {
              status: true,
              leaveStatus: "accepted", // Only count pending leave requests
              userId: user.userId,
              companyId: company?.companyId, // Filter by company
              [Op.or]: [
                {
                  fromDate: { [Op.lte]: yesterdayEnd }, // Leave starts on or before the holiday's end
                  toDate: { [Op.gte]: yesterdayStart }, // Leave ends on or after the holiday's start
                },
                // Exact date check: Leave starts exactly on holidayStart
                Sequelize.where(
                  Sequelize.fn("DATE", Sequelize.col("fromDate")),
                  Sequelize.fn("DATE", yesterdayStart) // Extract date for precise match
                ),
                // Exact date check: Leave ends exactly on holidayStart
                Sequelize.where(
                  Sequelize.fn("DATE", Sequelize.col("toDate")),
                  Sequelize.fn("DATE", yesterdayStart) // Extract date for precise match
                ),
              ],
            },
            attributes: ["fromDate", "toDate", "userId"], // Fetch only the date fields for simplicity
            raw: true,
          });
          if (allLeaves.length > 0) {
            // console.log(`leave taken by user`);
            continue;
          }
          // Find the user's attendance for the previous day
          const previousDayAttendance = await Attendance.findAll({
            where: {
              userId: user.userId,
              loginTime: {
                [Op.gte]: yesterdayStart,
                [Op.lte]: yesterdayEnd,
              },
            },
            attributes: [[sequelize.fn("MIN", sequelize.col("loginTime")), "minLoginTime"]],
            raw: true,
          });
          if (!previousDayAttendance[0].minLoginTime) {
            await applyLeave(company?.companyId, user?.userId, 1, yesterdayEnd);
          }
          // Proceed with other business logic (e.g., approve leaves)
          console.log(`Processed leave updates for user ${user.userId} on ${previousDayAttendance[0].minLoginTime}`);
          // }
        }
      }
    }
    console.log("================ Absent leave Cron run successfully.================ ", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error during leave processing:", error);
    let newErr = addCronErrorHandling(companyId, cronName, error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

const applyLeave = async (companyId, userId, totalLeaveDays, leaveDate) => {
  // console.log("leave : ", userId, totalLeaveDays, leaveDate);

  try {
    let date = moment(leaveDate);
    let newDate = date.utc().set({ hour: 0, minute: 0, second: 0, millisecond: 0 });
    const createAttandanceLeaveData = {
      userId: userId,
      fromDate: newDate,
      toDate: newDate,
      totalLeaveDays: totalLeaveDays,
      isAttendanceLeave: true,
      isLateLeaveMinusInSalary: true,
      leaveStatus: "accepted",
      isNormalLeave: false,
      companyId: companyId,
    };
    await Leave.create(createAttandanceLeaveData);
    console.log(`Applied ${totalLeaveDays} leave for user ${userId} on ${leaveDate}`);
  } catch (error) {
    console.error(`Error applying leave for user ${userId}:`, error);
  }
};

module.exports.autoDeleteLeave = async (companyId, userId, lastWorkingDate) => {
  try {
    // Ensure `lastWorkingDate` is a moment date
    lastWorkingDate = moment(lastWorkingDate);

    // console.log(" lastWorkingDate : ", lastWorkingDate);
    // Update the status to false for:

    const [affectedRows] = await Leave.update(
      { status: false },
      {
        where: {
          companyId,
          userId,
          [Sequelize.Op.or]: [
            {
              // Leaves that start after `lastWorkingDate`
              fromDate: {
                [Sequelize.Op.gt]: lastWorkingDate.toDate(),
              },
            },
            {
              // Leaves that start before and end after `lastWorkingDate`
              fromDate: {
                [Sequelize.Op.lte]: lastWorkingDate.toDate(),
              },
              toDate: {
                [Sequelize.Op.gt]: lastWorkingDate.toDate(),
              },
            },
          ],
          status: true,
        },
      }
    );

    console.log(`Auto-delete affected ${affectedRows} leave(s) for userId ${userId}.`);

    return affectedRows;
  } catch (error) {
    console.error(`Error in Auto Delete Leave for user ${userId}:`, error);
  }
};

module.exports.inActiveUser = async (companyId, userId) => {
  try {
    const inActiveUser = await User.update(
      { status: false },
      {
        where: {
          companyId: companyId,
          userId: userId,
        },
      }
    );
    const inActiveEmployee = await Employee.update(
      { isActive: false },
      {
        where: {
          companyId: companyId,
          userId: userId,
        },
      }
    );

    // console.log(
    //   `Inactive affected ${inActiveUser} users(s) for userId ${userId}.`
    // );
  } catch (error) {
    console.error(`Error in Auto Delete Leave for user ${userId}:`, error);
  }
};
