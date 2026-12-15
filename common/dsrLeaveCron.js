const { User, EmployeeWorkDetail, sequelize, Company, Leave, EmployeeDSR, Holiday, NonWorkingDay, CronSetting } = require("../config/database");
const moment = require("moment");

const { Op, Sequelize } = require("sequelize");
const { findYesterDayLeave } = require("./common");
const { addCronHistory } = require("./addCronHistory");

module.exports.addDSRLeave = async (companyId, cronName, cronRunDate) => {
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
            name: "Add DSR leave",
            activeStatus: true,
          },
        },
      ],
    });

    // Calculate the start and end of yesterday
    let yesterdayStart = moment().subtract(1, "days").startOf("day").format("YYYY-MM-DD HH:mm:ss");
    let yesterdayEnd = moment().subtract(1, "days").endOf("day").format("YYYY-MM-DD HH:mm:ss");

    if (cronRunDate) {
      yesterdayStart = moment(cronRunDate).subtract(1, "days").startOf("day").format("YYYY-MM-DD HH:mm:ss");
      yesterdayEnd = moment(cronRunDate).subtract(1, "days").endOf("day").format("YYYY-MM-DD HH:mm:ss");
    }

    for (const company of companies) {
      const isCronRun = company.cronSettings.find((val) => val.name === "Add DSR leave" && val.activeStatus === true);
      if (isCronRun) {
        // console.log("companyId : ", company?.companyId);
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
        const users = await User.findAll({
          distinct: true,
          where: {
            companyId: company?.companyId,
            isAdmin: false,
            status: true,
          },
          include: [
            {
              model: EmployeeWorkDetail,
              as: "employeeWorkDetails",
              attributes: ["workingHr", "graceTime", "isLateMark", "monthlyLateMarkAllow", "shiftStartTime", "isShiftEndNextDay", "breakHr"],
            },
          ],
        });
        for (const user of users) {
          // console.log("user", user?.userId);
          if (nonWorkingDates.length > 0) {
            // console.log(
            //   `Skipping user ${user.userId} due to a non-working day or holiday on ${yesterdayStart}`
            // );
            continue;
          }
          if (user?.employeeWorkDetails) {
            // console.log(
            //   " ******************in main if *****************"
            // );
            // Query to check if attendance leave for yesterday is already added
            const attendaceLeaveFound = await Leave.findOne({
              where: {
                userId: user.userId,
                leaveStatus: "accepted",
                isAttendanceLeave: true,
                [Op.or]: [
                  {
                    fromDate: {
                      [Op.between]: [yesterdayStart, yesterdayEnd],
                    },
                  },
                  {
                    toDate: {
                      [Op.between]: [yesterdayStart, yesterdayEnd],
                    },
                  },
                ],
              },
            });
            if (!attendaceLeaveFound) {
              const leaveData = await checkDSRLeave(user, company, yesterdayStart, yesterdayEnd);
              // console.log("leaveData In IF : ");
              // console.log(leaveData, "leaveData");
              if (leaveData) {
                await applyLeave(leaveData);
              }
            } else {
              const leaveData = await checkDSRLeave(user, company, yesterdayStart, yesterdayEnd);
              // console.log("leaveData In ELSE : ", leaveData);
              // console.log("attendaceLeaveFound : ", attendaceLeaveFound);
              if (parseFloat(leaveData?.totalLeaveDays) > parseFloat(attendaceLeaveFound?.totalLeaveDays)) {
                // console.log(
                //   "leaveData In If  add DSR leave: ",
                //   attendaceLeaveFound
                // );
                // Update the previous leave entry to set status as false and leaveStatus to 'rejected'
                await Leave.update(
                  {
                    status: false,
                    leaveStatus: "rejected",
                  },
                  {
                    where: {
                      leaveId: attendaceLeaveFound.leaveId, // assuming the primary key is 'id'
                    },
                  }
                );
                await applyLeave(leaveData);
              }
            }
          }
        }
      }
    }

    console.log("================ DSR Leave Add Cron run successfully ================", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error during leave addition:", error);
    let newErr = addCronErrorHandling(companyId, cronName, error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

// Helper function to apply leave
const applyLeave = async (createLeaveData) => {
  const { companyId, userId, totalLeaveDays, leaveDate, isFirstHalf } = createLeaveData;

  try {
    const createAttandanceLeaveData = {
      userId: userId,
      fromDate: leaveDate,
      toDate: leaveDate,
      isFirstHalf: isFirstHalf,
      totalLeaveDays: totalLeaveDays,
      isDSRLeave: true,
      leaveStatus: "accepted",
      isLateLeaveMinusInSalary: true,
      isNormalLeave: false,
      companyId: companyId,
    };
    const leaveAdded = await Leave.findOne({
      where: {
        userId: userId,
        fromDate: leaveDate,
        toDate: leaveDate,
        isDSRLeave: true,
        companyId: companyId,
      },
    });
    await Leave.create(createAttandanceLeaveData);
    // console.log(
    //   `Applied ${totalLeaveDays} leave for user ${userId} on ${leaveDate}`
    // );
  } catch (error) {
    console.error(`Error applying leave for user ${userId}:`, error);
  }
};

const checkDSRLeave = async (user, company, yesterdayStart, yesterdayEnd) => {
  const employeeWorkDetail = user?.employeeWorkDetails;
  const { workingHr, graceTime, breakHr } = employeeWorkDetail;

  // Query to get total DSR hours for yesterday
  const employeeDSR = await EmployeeDSR.findAll({
    where: {
      userId: user.userId,
      date: { [Op.between]: [yesterdayStart, yesterdayEnd] },
    },
    attributes: [[sequelize.literal(`SUM(TIME_TO_SEC(timeSummary)) / 3600`), "totalDSRHours"]],
  });
  const leaveFound = await findYesterDayLeave(
    company?.companyId,
    user?.userId,
    // moment().subtract(1, "days").endOf("day").toDate()
    moment(yesterdayEnd).toDate()
  ); // Use yesterdayEnd (or yesterdayStart if that's what your function needs)

  // here add logic like if employee total dsr hrs and employee working hrs not matched means dsr hrs is less than working hrs then check if half of working hrs then add leave for 0.5 day if greater than half then add leave for 1 day
  const totalDSRHours = employeeDSR[0]?.dataValues?.totalDSRHours ? employeeDSR[0]?.dataValues?.totalDSRHours : 0;
  const breakHourtotal = breakHr ? breakHr : "00:00";
  const workingHours = moment.duration(workingHr).asHours() - moment.duration(breakHourtotal).asHours() - moment.duration(graceTime).asHours();
  if (leaveFound) {
    if (totalDSRHours < workingHours / 2) {
      // Less than half -> Apply half-day leave
      return {
        companyId: company.companyId,
        userId: user.userId,
        totalLeaveDays: 0.5,
        leaveDate: moment().subtract(1, "days").format("YYYY-MM-DD"),
        isFirstHalf: true,
      };
    }
  } else {
    // console.log("else called");

    // const yesterdayStart = moment().subtract(1, "days").startOf("day").toDate(); // Start of the previous day
    // const yesterdayEnd = moment().subtract(1, "days").endOf("day").toDate(); // End of the previous day

    const allLeaves = await Leave.findAll({
      where: {
        status: true,
        leaveStatus: "accepted", // Only count pending leave requests
        userId: user.userId,
        companyId: company?.companyId, // Filter by company
        [Op.or]: [
          {
            fromDate: { [Op.lte]: yesterdayEnd },
            toDate: { [Op.gte]: yesterdayStart },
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

    // console.log(" allLeaves.length ", allLeaves.length);

    if (allLeaves.length > 0) {
      // console.log(`leave taken by user`);
    } else {
      // console.log(totalDSRHours, "totalDSRHours", workingHours, "workingHours");
      // Check if total DSR hours are less than the working hours
      if (totalDSRHours < workingHours) {
        const halfWorkingHours = workingHours / 2;
        // console.log(halfWorkingHours, "halfWorkingHours");
        if (totalDSRHours < halfWorkingHours) {
          // console.log(user.userId, "full day leave");
          // If DSR hours are less than half of the working hours, apply half-day leave
          return {
            companyId: company.companyId,
            userId: user.userId,
            totalLeaveDays: 1,
            // leaveDate: moment().subtract(1, "days").format("YYYY-MM-DD"),
            leaveDate: moment(yesterdayStart).format("YYYY-MM-DD"),
            isFirstHalf: false,
          };
        } else {
          // If DSR hours are greater than or equal to half but less than working hours, apply full-day leave
          return {
            companyId: company.companyId,
            userId: user.userId,
            totalLeaveDays: 0.5,
            // leaveDate: moment().subtract(1, "days").format("YYYY-MM-DD"),
            leaveDate: moment(yesterdayStart).format("YYYY-MM-DD"),
            isFirstHalf: true,
          };
        }
      }
    }
  }
};
