const {
  User,
  Attendance,
  LoginHistory,
  EmployeeWorkDetail,
  sequelize,
  Company,
  Leave,
  CronSetting,
} = require("../config/database");
const moment = require("moment");

const { Op, Sequelize, where } = require("sequelize");
const { autoApproveLeave } = require("./autoApproveLeaveCron");
const {
  findYesterDayLeave,
  checkLeaveAddedByAttendaceOrDSR,
} = require("./common");
const { addCronErrorHandling } = require("./errorHandling");
const { addCronHistory } = require("./addCronHistory");

module.exports.addLateMark = async (companyId, cronName, cronRunDate) => {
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
            name: "Add late mark",
            activeStatus: true,
          },
        },
      ],
    });

    for (const company of companies) {
      const isCronRun = company.cronSettings.find(
        (val) => val.name === "Add late mark" && val.activeStatus === true
      );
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
              attributes: [
                "workingHr",
                "graceTime",
                "isLateMark",
                "monthlyLateMarkAllow",
                "shiftStartTime",
                "isShiftEndNextDay",
              ],
            },
          ],
        });
        let yesterDayDate; // Declare yesterDayDate outside the if block

        if (cronRunDate) {
          yesterDayDate = moment(cronRunDate)
            .subtract(1, "days")
            .format("YYYY-MM-DD");
        } else {
          yesterDayDate = moment().subtract(1, "days").format("YYYY-MM-DD");
        }
        for (const user of users) {
          const halfDayLeaveFound = await findYesterDayLeave(
            company?.companyId,
            user?.userId,
            yesterDayDate // Use yesterDayDate here
          );
          // console.log("userId : ", user?.userId);
          // console.log("halfDayLeaveFound : ", halfDayLeaveFound);
          // Check if the employee already has a punch-in for the yester day
          const existingAttendance = await Attendance.findOne({
            where: {
              userId: user.userId,
              loginTime: {
                [Op.gte]: moment(yesterDayDate).startOf("day").toDate(), // Use yesterDayDate
                [Op.lte]: moment(yesterDayDate).endOf("day").toDate(), // Use yesterDayDate
              },
            },
            attributes: [
              "attendanceId",
              [sequelize.fn("MIN", sequelize.col("loginTime")), "minLoginTime"],
            ],
            raw: true,
          });
          if (user?.employeeWorkDetails) {
            // Only apply late check if this is the first punch-in for the day
            if (existingAttendance && existingAttendance?.attendanceId) {
              const { shiftStartTime, graceTime, isLateMark, workingHr } =
                user?.employeeWorkDetails; // Employee's start time and grace period
              // console.log("workingHr : ", workingHr);
              // console.log("graceTime : ", graceTime);
              // console.log(" in if ", isLateMark);
              if (isLateMark) {
                const isLate =
                  halfDayLeaveFound && halfDayLeaveFound?.isSecondHalf
                    ? checkLateMark(
                        existingAttendance,
                        shiftStartTime,
                        graceTime
                      )
                    : checkLateMark(
                        existingAttendance,
                        shiftStartTime,
                        graceTime
                      );
                // Update isLate in existingAttendance based on the result
                console.log("isLate : ", isLate);
                existingAttendance.isLate = isLate ? true : false;
                await Attendance.update(existingAttendance, {
                  where: { attendanceId: existingAttendance?.attendanceId },
                });

                await checkForAddLateMarkLeave(
                  user?.employeeWorkDetails,
                  user?.userId,
                  company?.companyId,
                  isLate,
                  yesterDayDate // Pass yesterDayDate to checkForAddLateMarkLeave
                );
              }
            }
          }
        }
      }
    }

    console.log(
      "================ Add late mark Cron run successfully ================",
      companyId
    );
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error during leave addition:", error);
    let newErr = addCronErrorHandling(companyId, cronName, error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

// Helper function to check if the user is late
const checkLateMark = (existingAttendance, shiftStartTime, graceTime) => {
  // Calculate the expected start time by adding grace time to shift start time
  const expectedStartTime = moment()
    .set({
      hour: moment(shiftStartTime, "HH:mm").hour(),
      minute: moment(shiftStartTime, "HH:mm").minute(),
      second: 0,
      millisecond: 0,
    })
    .add(graceTime, "minutes"); // Add grace time

  // console.log("shiftStartTime : ", moment(shiftStartTime).format("HH:mm"));

  // Use only the time part for punchInTime by combining today's date with the loginTime's time part
  const punchInTime = moment(existingAttendance.minLoginTime).set({
    year: moment().year(),
    month: moment().month(),
    date: moment().date(),
  });

  // console.log("expectedStartTime : ", expectedStartTime.format("HH:mm"));
  // console.log("punchInTime : ", punchInTime.format("HH:mm"));

  // Check if punchInTime is after the expectedStartTime
  return punchInTime.isAfter(expectedStartTime);
};

const checkForAddLateMarkLeave = async (
  employeeWorkDetail,
  userId,
  companyId,
  isLate,
  yesterDayDate
) => {
  const { monthlyLateMarkAllow, workingHr, graceTime, isShiftEndNextDay } =
    employeeWorkDetail;

  const lateMarksCount = await Attendance.count({
    where: {
      userId: userId,
      isLate: true,
      loginTime: {
        [Op.gte]: moment().startOf("month").toDate(), // This remains as current month
        [Op.lte]: moment().endOf("month").toDate(), // This remains as current month
      },
    },
  });

  // console.log(
  //   "lateMarksCount : ",
  //   lateMarksCount,
  //   " monthlyLateMarkAllow :",
  //   monthlyLateMarkAllow
  // );
  console.log("in checkForAddLateMarkLeave lateMarksCount : ", lateMarksCount);
  console.log(
    "in checkForAddLateMarkLeave parseInt(monthlyLateMarkAllow) : ",
    parseInt(monthlyLateMarkAllow)
  );
  if (lateMarksCount >= parseInt(monthlyLateMarkAllow)) {
    if (isLate) {
      await applyLeave(
        companyId,
        userId,
        1,
        yesterDayDate // Use yesterDayDate here
      );
    }
  }
};
// Helper function to apply leave
const applyLeave = async (companyId, userId, totalLeaveDays, leaveDate) => {
  console.log("leave : ", userId, totalLeaveDays, leaveDate);

  try {
    const findLeave = await checkLeaveAddedByAttendaceOrDSR(
      companyId,
      userId,
      leaveDate,
      true
    );

    if (!findLeave) {
      const createAttandanceLeaveData = {
        userId: userId,
        fromDate: leaveDate,
        toDate: leaveDate,
        totalLeaveDays: totalLeaveDays,
        isAttendanceLeave: true,
        leaveStatus: "accepted",
        isLateLeaveMinusInSalary: true,
        isNormalLeave: false,
        companyId: companyId,
      };
      // console.log(createAttandanceLeaveData);
      await Leave.create(createAttandanceLeaveData);
      // console.log(
      //   `Applied ${totalLeaveDays} leave for user ${userId} on ${leaveDate}`
      // );
    }
  } catch (error) {
    console.error(`Error applying leave for user ${userId}:`, error);
  }
};
