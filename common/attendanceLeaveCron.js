const { User, Attendance, EmployeeWorkDetail, sequelize, Company, Leave, CronSetting } = require("../config/database");
const moment = require("moment");

const { Op, Sequelize } = require("sequelize");
const { findYesterDayLeave } = require("./common");
const { addCronErrorHandling } = require("./errorHandling");
const { addCronHistory } = require("./addCronHistory");

module.exports.logoutAndUpdateTime = async (companyId, cronName, cronRunDate) => {
  let startTime = new Date();

  try {
    const companies = await Company.findAll({
      where: { status: true, companyId: companyId, isActive: true },
      include: [
        {
          required: false,
          model: CronSetting,
          as: "cronSettings",
          attributes: ["name", "companyId", "activeStatus"],
          where: {
            name: "Auto logout",
            activeStatus: true,
          },
        },
      ],
    });
    for (const company of companies) {
      const isCronRun = company.cronSettings.find((val) => val.name === "Auto logout" && val.activeStatus === true);
      // console.log("isCronRun : ", isCronRun);

      if (isCronRun) {
        const users = await User.findAll({
          where: { status: true, companyId: company.companyId },
        });
        // console.log("users.lenght : ", users?.length);
        // The date will be today's date
        // const today = moment().format("YYYY-MM-DD");
        // Get yesterday's date
        let yesterdayStart = moment().subtract(1, "days").startOf("day").toDate(); // Start of the previous day
        let yesterdayEnd = moment().subtract(1, "days").endOf("day").toDate(); // End of the previous day

        if (cronRunDate) {
          yesterdayStart = moment(cronRunDate).subtract(1, "days").startOf("day").toDate(); // Start of the previous day
          yesterdayEnd = moment(cronRunDate).subtract(1, "days").endOf("day").toDate(); // End of the previous day
        }

        for (const user of users) {
          const attendance = await Attendance.findOne({
            where: {
              userId: user?.userId,
              loginTime: {
                [Op.gte]: yesterdayStart, // Greater than or equal to the start of yesterday
                [Op.lt]: yesterdayEnd, // Less than the end of yesterday
              },
              logoutTime: null,
            },
          });
          let employeeWorkDetails = await EmployeeWorkDetail.findOne({
            where: {
              userId: user?.userId,
            },
          });
          if (attendance) {
            const firstLoginAttendence = await Attendance.findOne({
              where: {
                status: true,
                userId: user?.userId,
                createdAt: {
                  [Op.gte]: yesterdayStart, // Greater than or equal to the start of yesterday
                  [Op.lt]: yesterdayEnd, // Less than the end of yesterday
                },
              },
              order: [["createdAt", "ASC"]],
            });
            const date = moment(firstLoginAttendence?.loginTime);
            const [hours, minutes] = employeeWorkDetails?.workingHr.split(":");
            date.add(hours, "hours").add(minutes, "minutes");
            attendance.logoutTime = date.toISOString();
            attendance.save();
          }
        }
      }
    }
    console.log("================ Logged out users and inserted attendance records successfully! ================", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error during logout and attendance insertion:", error);
    let newErr = addCronErrorHandling(companyId, cronName, error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

module.exports.addAttendanceLeave = async (companyId, cronName, cronRunDate) => {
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
            name: "Add attendance leave",
            activeStatus: true,
          },
        },
      ],
    });

    let yesterdayStart, yesterdayEnd; // Declare these outside the if block

    if (cronRunDate) {
      yesterdayStart = moment(cronRunDate).subtract(1, "days").startOf("day").toDate();
      yesterdayEnd = moment(cronRunDate).subtract(1, "days").endOf("day").toDate();
    } else {
      yesterdayStart = moment().subtract(1, "days").startOf("day").toDate();
      yesterdayEnd = moment().subtract(1, "days").endOf("day").toDate();
    }

    for (const company of companies) {
      const isCronRun = company.cronSettings.find((val) => val.name === "Add attendance leave" && val.activeStatus === true);
      if (isCronRun) {
        // console.log("companyId : ", company?.companyId);
        const users = await User.findAll({
          where: {
            companyId: company?.companyId,
            isAdmin: false,
            status: true,
          },
          include: [
            {
              model: EmployeeWorkDetail,
              as: "employeeWorkDetails",
              attributes: ["workingHr", "graceTime", "isLateMark", "monthlyLateMarkAllow", "shiftStartTime", "isShiftEndNextDay"],
            },
          ],
        });
        for (const user of users) {
          if (user?.employeeWorkDetails) {
            const employeeWorkDetail = user?.employeeWorkDetails;
            const { isLateMark, monthlyLateMarkAllow, workingHr, graceTime, isShiftEndNextDay } = employeeWorkDetail;

            const leaveFound = await findYesterDayLeave(
              company?.companyId,
              user?.userId,
              // moment().subtract(1, "days").endOf("day").toDate()
              moment(yesterdayEnd).toDate() // Use yesterdayEnd consistently
            );

            // console.log("user.userId : ", user.userId);
            // Get the previous day's attendance (min login time and max logout time)
            const previousDayAttendance = await Attendance.findAll({
              where: {
                userId: user.userId,
                // loginTime: {
                //   [Op.gte]: moment()
                //     .subtract(1, "days")
                //     .startOf("day")
                //     .toDate(),
                //   [Op.lte]: moment().subtract(1, "days").endOf("day").toDate(),
                // },
                loginTime: {
                  [Op.gte]: yesterdayStart, // Use yesterdayStart
                  [Op.lte]: yesterdayEnd, // Use yesterdayEnd
                },
              },
              attributes: [[sequelize.fn("MIN", sequelize.col("loginTime")), "minLoginTime"]],
              raw: true,
            });
            const { minLoginTime } = previousDayAttendance[0];
            // console.log("minLoginTime : ", minLoginTime);
            let maxLogoutTime; // Declare maxLogoutTime variable
            if (isShiftEndNextDay) {
              // console.log(" in if  isShiftEndNextDay");
              // Get the next day's logout time if the shift ends the next day
              const nextDayAttendance = await Attendance.findAll({
                where: {
                  userId: user.userId,
                  loginTime: {
                    [Op.gte]: moment(yesterdayEnd).add(1, "days").startOf("day").toDate(), // Start of the *next* day
                    [Op.lt]: moment(yesterdayEnd).add(1, "days").endOf("day").toDate(), // End of the *next* day
                  },
                },
                attributes: [[sequelize.fn("MAX", sequelize.col("logoutTime")), "maxLogoutTime"]],
                raw: true,
              });
              // console.log("nextDayAttendance : ", nextDayAttendance);
              maxLogoutTime = nextDayAttendance[0]?.maxLogoutTime;
            } else {
              // console.log(" in else");

              // If not ending next day, use the previous day's attendance to get maxLogoutTime
              const previousDayLogoutTime = await Attendance.findAll({
                where: {
                  userId: user.userId,
                  // loginTime: {
                  //   [Op.gte]: moment()
                  //     .subtract(1, "days")
                  //     .startOf("day")
                  //     .toDate(),
                  //   [Op.lte]: moment()
                  //     .subtract(1, "days")
                  //     .endOf("day")
                  //     .toDate(),
                  // },
                  loginTime: {
                    [Op.gte]: yesterdayStart, // Correct: Use yesterdayStart
                    [Op.lt]: yesterdayEnd, // Correct: Use yesterdayEnd
                  },
                },
                attributes: [[sequelize.fn("MAX", sequelize.col("logoutTime")), "maxLogoutTime"]],
                raw: true,
              });
              maxLogoutTime = previousDayLogoutTime[0]?.maxLogoutTime;
              // console.log("maxLogoutTime : ", maxLogoutTime);
            }
            if (minLoginTime && maxLogoutTime) {
              // Calculate worked hours
              const workedHours = moment.duration(moment(maxLogoutTime).diff(moment(minLoginTime))).asHours();
              const workingHoursDetail = moment.duration(workingHr).asHours();
              const graceHours = moment.duration(graceTime).asHours();
              // console.log("workingHoursDetail : ", workingHoursDetail);
              // console.log("graceHours : ", graceHours);
              // Adjust working hours by grace time
              let totalExpectedHours = workingHoursDetail - graceHours;
              // console.log("workedHours : ", workedHours);
              // console.log("totalExpectedHours : ", totalExpectedHours);
              // console.log(leaveFound, "leaveFound");
              if (leaveFound) {
                if (workedHours < totalExpectedHours / 2) {
                  // Less than half -> Apply half-day leave
                  await applyLeave(
                    user.companyId,
                    user.userId,
                    0.5,
                    // moment().subtract(1, "days").format("YYYY-MM-DD"),
                    moment(yesterdayStart).format("YYYY-MM-DD"), // Use yesterdayStart and format
                    true
                  );
                }
              } else {
                // const yesterdayStart = moment()
                //   .subtract(1, "days")
                //   .startOf("day")
                //   .toDate(); // Start of the previous day
                // const yesterdayEnd = moment()
                //   .subtract(1, "days")
                //   .endOf("day")
                //   .toDate(); // End of the previous day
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
                  continue;
                }
                if (workedHours < totalExpectedHours) {
                  const halfWorkingHr = totalExpectedHours / 2;
                  // console.log("halfWorkingHr : ", halfWorkingHr);
                  // Compare worked hours with expected working hours
                  if (workedHours < halfWorkingHr) {
                    // More than half -> Apply full-day leave
                    await applyLeave(
                      user.companyId,
                      user.userId,
                      1,
                      // moment().subtract(1, "days").format("YYYY-MM-DD"),
                      moment(yesterdayStart).format("YYYY-MM-DD"), // Use yesterdayStart and format
                      false
                    );
                  } else {
                    // Less than half -> Apply half-day leave
                    await applyLeave(
                      user.companyId,
                      user.userId,
                      0.5,
                      // moment().subtract(1, "days").format("YYYY-MM-DD"),
                      moment(yesterdayStart).format("YYYY-MM-DD"), // Use yesterdayStart and format
                      true
                    );
                  }
                }
              }
            }
          }
        }
      }
    }

    console.log("================ Attendance Leave Add Cron run successfully ================", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error during leave addition:", error);
    let newErr = addCronErrorHandling(companyId, cronName, error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

// Helper function to apply leave
const applyLeave = async (companyId, userId, totalLeaveDays, leaveDate, isFirstHalf) => {
  console.log("leave : ", userId, totalLeaveDays, leaveDate);

  try {
    const createAttandanceLeaveData = {
      userId: userId,
      fromDate: leaveDate,
      toDate: leaveDate,
      isFirstHalf: isFirstHalf,
      totalLeaveDays: totalLeaveDays,
      isAttendanceLeave: true,
      isLateLeaveMinusInSalary: true,
      leaveStatus: "accepted",
      isNormalLeave: false,
      companyId: companyId,
    };
    // console.log(createAttandanceLeaveData);
    await Leave.create(createAttandanceLeaveData);
    // console.log(
    //   `Applied ${totalLeaveDays} leave for user ${userId} on ${leaveDate}`
    // );
  } catch (error) {
    console.error(`Error applying leave for user ${userId}:`, error);
  }
};
