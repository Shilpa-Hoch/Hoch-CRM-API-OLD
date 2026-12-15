const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");
const {
  Employee,
  Leave,
  LeaveTypeMaster,
  User,
  EmailTemplate,
  SampleTemplate,
  EmailNotification,
  RegularizeHolidayLeave,
  NonWorkingDay,
  Holiday,
  Attendance,
  EmployeeDSR,
  EmployeeWorkDetail,
  sequelize,
  Company,
} = require("../../config/database");
const { addNotification } = require("../notification/notificationController");
const moment = require("moment/moment");
const { calculateLeave } = require("../../common/calculateLeave");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { reGenerateEmployeeSalaryAfterLeaveRegularize } = require("../../common/regenerateEmployeeSalaryAfterLeaveRegularize");
const { getWorkingYearDate, timeToMinutes, getWorkingYear, getTotalNonWorkingDaysInMonth, getTotalHolidaysInMonth, getTotalDaysInMonth } = require("../../common/common");
const { findJoiningDate } = require("../../common/salaryCron");

module.exports.getLeaves = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "leaveId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const userId = req?.query?.userId;
    const leaveStatus = req?.query?.leaveStatus;

    const personalLeave = req?.query?.personalLeave;

    let order = [sort, sortOrder];
    if (sort === "leaveType") {
      order = [{ model: LeaveTypeMaster, as: "leaveType" }, "name", sortOrder];
    }
    if (sort === "employeeId") {
      order = [{ model: User, as: "userName" }, { model: Employee, as: "employeeData" }, "employeeId", sortOrder];
    }
    if (sort === "employeeName") {
      order = [{ model: User, as: "userName" }, "firstName", sortOrder];
    }
    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (leaveStatus) {
      query["leaveStatus"] = leaveStatus;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    if (userId) {
      query["userId"] = userId;
    }

    query["fromDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (!authUser.isAdmin) {
      if (!authUser?.isHr) {
        query[Op.or] = [{ userId: authUser.userId }, { reportTo: authUser.userId }];
      }
      if (personalLeave === "true") {
        query["userId"] = authUser.userId;
      }
      if (personalLeave === "false") {
        query["reportTo"] = authUser.userId;
      }
    }

    const leaves = await Leave.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: LeaveTypeMaster,
          as: "leaveType",
          attributes: ["name"],
        },
        {
          model: User,
          as: "userName",
          attributes: ["profileImage", "firstName", "lastName"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["employeeId"],
            },
          ],
        },

        {
          model: User,
          as: "reportToName",
          attributes: ["profileImage", "firstName", "lastName"],
        },
        {
          model: User,
          as: "hrName",
          attributes: ["profileImage", "firstName", "lastName"],
        },
        {
          model: User,
          as: "adminName",
          attributes: ["profileImage", "firstName", "lastName"],
        },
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
      order: [order],
    });

    // let results = leaves?.rows;
    // if (authUser.isAdmin && leaves?.rows?.length) {
    //   results = [];
    //   for (let leave of leaves?.rows) {
    //     let employee = await Employee.findOne({
    //       where: { userId: leave.userId },
    //     });
    //     if (employee) {
    //       leave = leave.toJSON();
    //       leave.employeeId = employee.employeeId;
    //     }
    //     results.push(leave);
    //   }
    // }

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: leaves?.rows,
      count: leaves?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getHolidayRegularizedLeaves = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "leaveDate";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];
    const userId = req?.query?.userId;

    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    if (userId) {
      query["userId"] = userId;
    }

    query["leaveDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (!authUser.isAdmin) {
      if (!authUser?.isHr) {
        query["userId"] = authUser.userId;
      }
    }

    const leaves = await RegularizeHolidayLeave.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["profileImage", "firstName", "lastName"],
        },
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
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: leaves?.rows,
      count: leaves?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.countRemainingLeaveDays = async (authUser, leaveTypeId, fromDate, toDate) => {
  try {
    const companyId = authUser?.companyId;
    const userId = authUser.userId;
    const leavePolicy = authUser?.companyDetail?.leavePolicy;
    const workYear = authUser?.companyDetail?.workingYear;
    // const fromDate = fromDate ? new Date(fromDate) : null;
    // const toDate = toDate ? new Date(toDate) : null;

    // Get leave type details for total leave days allowed
    const leaveTypeDetail = await LeaveTypeMaster.findOne({
      where: { leaveTypeId: leaveTypeId },
    });

    const totalGivenLeaveDays = leaveTypeDetail?.days;

    // If fromDate and toDate are provided, check if they span multiple months
    if (fromDate && toDate) {
      const fromMonth = fromDate.getMonth();
      const fromYear = fromDate.getFullYear();
      const toMonth = toDate.getMonth();
      const toYear = toDate.getFullYear();

      // If dates span multiple months
      if (fromMonth !== toMonth || fromYear !== toYear) {
        let monthWiseBalance = {};

        // Calculate remaining days for each month
        const currentDate = new Date(fromDate);
        // currentDate.add(1, "day");
        const endDate = new Date(toDate);
        endDate.setHours(23, 59, 59, 999);

        while (currentDate <= endDate) {
          const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
          const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
          const monthKey = moment(currentDate).format("YYYY-MM");

          // Initialize remaining days for this month
          let remainingDays = parseFloat(totalGivenLeaveDays);

          let query = {
            status: true,
            companyId: companyId,
            userId: userId,
            leaveStatus: { [Op.notIn]: ["rejected", "regularized"] },
          };

          let include = [
            {
              model: LeaveTypeMaster,
              as: "leaveType",
              attributes: ["name", "leaveTypeId", "days"],
              where: { leaveTypeId: leaveTypeId },
            },
            {
              model: User,
              as: "userName",
              attributes: ["firstName", "lastName", "userId"],
            },
          ];

          // Adjust the query based on the leave policy
          if (leavePolicy === "monthly") {
            query["fromDate"] = { [Op.between]: [monthStart, monthEnd] };
            query["toDate"] = { [Op.between]: [monthStart, monthEnd] };
          }
          if (leavePolicy === "yearly") {
            const result = await getWorkingYearDate(currentDate, workYear);
            query["fromDate"] = {
              [Op.between]: [result?.sDate, result?.eDate],
            };
            query["toDate"] = { [Op.between]: [result?.sDate, result?.eDate] };
          }

          // Handle late leave minus in salary case
          if (leaveTypeDetail?.isLateLeaveMinusInSalary) {
            include = [
              {
                model: LeaveTypeMaster,
                as: "leaveType",
                attributes: ["name", "leaveTypeId", "days"],
                where: { leaveTypeId: leaveTypeId },
                required: false,
              },
              {
                model: User,
                as: "userName",
                attributes: ["firstName", "lastName", "userId"],
              },
            ];
            query["isLateLeaveMinusInSalary"] = true;

            const joiningDateRes = await findJoiningDate(companyId, userId);
            const workingYear = await getWorkingYear(moment(currentDate), workYear);

            if (workingYear === joiningDateRes?.year) {
              if (leavePolicy === "yearly") {
                if (workYear === "calender") {
                  let months = 12 - joiningDateRes.month;
                  const finalDays = (remainingDays * months) / 12;
                  remainingDays = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
                }
                if (workYear === "accounting") {
                  let findMonth = joiningDateRes.month;
                  if (findMonth >= 4 && findMonth <= 12) {
                    findMonth = findMonth - 3;
                  } else if (findMonth <= 3) {
                    findMonth = findMonth + 9;
                  }
                  let months = 12 - findMonth;
                  const finalDays = (remainingDays * months) / 12;
                  remainingDays = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
                }
              }
            }
          } else {
            query["isLateLeaveMinusInSalary"] = false;
          }

          // Fetch the leaves taken by the user for the current month
          const leaves = await Leave.findAll({
            where: query,
            include: include,
          });

          // Subtract totalLeaveDays for each leave entry from the total allowed leave days
          if (leaves.length) {
            for (const leave of leaves) {
              if (leave?.isRegularizedByHoliday) {
                const totalLeaveDaysSum = await RegularizeHolidayLeave.sum("totalLeaveDays", {
                  where: {
                    userId: leave?.userId,
                    companyId: leave?.companyId,
                    leaveDate: {
                      [Op.gte]: leave?.fromDate,
                      [Op.lt]: moment(leave?.toDate).add(1, "day").format("YYYY-MM-DD"),
                    },
                    status: true,
                  },
                });
                remainingDays -= parseFloat(leave.totalLeaveDays) - parseFloat(totalLeaveDaysSum);
              } else {
                remainingDays -= parseFloat(leave.totalLeaveDays);
              }
            }
          }

          // Store the remaining days for this month
          monthWiseBalance[monthKey] = {
            month: moment(currentDate).format("MMMM YYYY"),
            remainingDays: remainingDays,
            totalDays: totalGivenLeaveDays,
          };

          // Move to next month
          currentDate.setMonth(currentDate.getMonth() + 1);
          currentDate.setDate(1);
        }

        return {
          data: monthWiseBalance,
        };
      }
    }

    // Original logic for single month
    let query = {
      status: true,
      companyId: companyId,
      userId: userId,
      leaveStatus: { [Op.notIn]: ["rejected", "regularized"] },
    };

    let include = [
      {
        model: LeaveTypeMaster,
        as: "leaveType",
        attributes: ["name", "leaveTypeId", "days"],
        where: { leaveTypeId: leaveTypeId },
      },
      {
        model: User,
        as: "userName",
        attributes: ["firstName", "lastName", "userId"],
      },
    ];

    const date = fromDate || new Date();
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    if (leavePolicy === "monthly") {
      query["fromDate"] = { [Op.between]: [startOfMonth, endOfMonth] };
      query["toDate"] = { [Op.between]: [startOfMonth, endOfMonth] };
    }
    if (leavePolicy === "yearly") {
      const result = await getWorkingYearDate(date, workYear);
      query["fromDate"] = { [Op.between]: [result?.sDate, result?.eDate] };
      query["toDate"] = { [Op.between]: [result?.sDate, result?.eDate] };
    }

    if (leaveTypeDetail?.isLateLeaveMinusInSalary) {
      include = [
        {
          model: LeaveTypeMaster,
          as: "leaveType",
          attributes: ["name", "leaveTypeId", "days"],
          where: { leaveTypeId: leaveTypeId },
          required: false,
        },
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName", "userId"],
        },
      ];
      query["isLateLeaveMinusInSalary"] = true;

      const joiningDateRes = await findJoiningDate(companyId, userId);
      const workingYear = await getWorkingYear(moment(date), workYear);
      if (workingYear === joiningDateRes?.year) {
        if (leavePolicy === "yearly") {
          if (workYear === "calender") {
            let months = 12 - joiningDateRes.month;
            const finalDays = (remainingDays * months) / 12;
            remainingDays = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
          }
          if (workYear === "accounting") {
            let findMonth = joiningDateRes.month;
            if (findMonth >= 4 && findMonth <= 12) {
              findMonth = findMonth - 3;
            } else if (findMonth <= 3) {
              findMonth = findMonth + 9;
            }
            let months = 12 - findMonth;
            const finalDays = (remainingDays * months) / 12;
            remainingDays = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
          }
        }
      }
    } else {
      query["isLateLeaveMinusInSalary"] = false;
    }

    const leaves = await Leave.findAll({
      where: query,
      include: include,
    });

    let remainingDays = parseFloat(totalGivenLeaveDays);
    if (leaves.length) {
      for (const leave of leaves) {
        if (leave?.isRegularizedByHoliday) {
          const totalLeaveDaysSum = await RegularizeHolidayLeave.sum("totalLeaveDays", {
            where: {
              userId: leave?.userId,
              companyId: leave?.companyId,
              leaveDate: {
                [Op.gte]: leave?.fromDate,
                [Op.lt]: moment(leave?.toDate).add(1, "day").format("YYYY-MM-DD"),
              },
              status: true,
            },
          });
          remainingDays -= parseFloat(leave.totalLeaveDays) - parseFloat(totalLeaveDaysSum);
        } else {
          remainingDays -= parseFloat(leave.totalLeaveDays);
        }
      }
    }

    // For single month, return in the same format as multi-month
    const monthKey = moment(date).format("YYYY-MM");
    return {
      data: [
        {
          monthKey: moment(date).format("YYYY-MM"),
          month: moment(date).format("MMMM YYYY"),
          remainingDays: remainingDays,
          totalDays: totalGivenLeaveDays,
        },
      ],
    };
  } catch (error) {
    console.log("error in countRemainingLeaveDays", error);
    return error;
  }
};

module.exports.getLeavesReport = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;

    const authUser = req?.user;
    const userId = req?.query?.userId;
    const fromRegularized = req?.body?.fromRegularized;
    const company = await Company.findByPk(authUser?.companyId);
    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    let query = {
      // status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };

    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };

    let leaveRequired = false;
    if (fromRegularized === "true") {
      subQuery["isRegularizedByHoliday"] = false;
      subQuery["isRegularize"] = true;
      leaveRequired = true;
    }

    if (fromRegularized === "false") {
      subQuery["leaveStatus"] = "accepted";
    }

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    subQuery["fromDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (fromDate && toDate) {
      subQuery["fromDate"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }
    let result = await User.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Leave,
          where: subQuery,
          as: "leaveData",
          required: leaveRequired,
          include: [
            {
              model: LeaveTypeMaster,
              as: "leaveType",
              attributes: ["name"],
            },
            {
              model: User,
              as: "reportToName",
              attributes: ["firstName", "lastName"],
            },
            {
              model: User,
              as: "regularizeLeaveApprovedByDetail",
              attributes: ["firstName", "lastName"],
            },

            {
              model: User,
              as: "hrName",
              attributes: ["firstName", "lastName"],
            },
            {
              model: User,
              as: "adminName",
              attributes: ["firstName", "lastName"],
            },
          ],
        },
      ],
      // logging: true,
    });

    let resultFinal = [];

    const totalNonWorkingDays = await getTotalNonWorkingDaysInMonth(company?.companyId, moment(date));
    const totalHolidays = await getTotalHolidaysInMonth(company?.companyId, moment(date));
    const totalMonthDays = await getTotalDaysInMonth(moment(date));

    let companyWorkingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;

    let workingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;

    if (result?.rows?.length) {
      for (let usr of result.rows) {
        usr = usr.toJSON();

        const joiningDate = await findJoiningDate(company?.companyId, usr?.userId);

        let start = moment(joiningDate);
        const endOfMonth = moment(date).clone().endOf("month");

        if (start.isBetween(moment(date).startOf("month"))) {
          start = moment(date);

          const filteredNonWorkingDays = totalNonWorkingDays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));

          const filteredHolidays = totalHolidays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));
          const daysFromStartDate = endOfMonth.diff(start, "days") + 1;

          workingDays = daysFromStartDate - filteredNonWorkingDays.length - filteredHolidays.length;

          if (workingDays > companyWorkingDays) {
            workingDays = companyWorkingDays;
          }
        }
        const leaveData = await calculateLeave(usr.leaveData, date, endOfMonth, usr?.userId, company, companyWorkingDays, workingDays);
        usr.leaveData = leaveData.leaveDetails;
        usr.monthlyLeaveData = leaveData.monthlyLeaveData;
        resultFinal.push(usr);
      }
    }
    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: resultFinal,
      count: result?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLeavesReportExport = async (req, res) => {
  try {
    const authUser = req?.user;
    const fromRegularized = req?.body?.fromRegularized;
    const userId = req?.query?.userId;

    const company = await Company.findByPk(authUser?.companyId);
    let query = {
      // status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };

    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };
    let leaveRequired = false;

    if (fromRegularized === "true") {
      subQuery["isRegularizedByHoliday"] = false;
      subQuery["isRegularize"] = true;
      leaveRequired = true;
    }

    if (fromRegularized === "false") {
      subQuery["leaveStatus"] = "accepted";
    }

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }
    subQuery["fromDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    let result = await User.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: Leave,
          where: subQuery,
          as: "leaveData",
          required: leaveRequired,
          include: [
            {
              model: LeaveTypeMaster,
              as: "leaveType",
              attributes: ["name"],
            },
            {
              model: User,
              as: "regularizeLeaveApprovedByDetail",
              attributes: ["firstName", "lastName"],
            },
            {
              model: User,
              as: "reportToName",
              attributes: ["firstName", "lastName"],
            },
            {
              model: User,
              as: "hrName",
              attributes: ["firstName", "lastName"],
            },
            {
              model: User,
              as: "adminName",
              attributes: ["firstName", "lastName"],
            },
          ],
        },
      ],
    });

    let resultFinal = [];

    const totalNonWorkingDays = await getTotalNonWorkingDaysInMonth(company?.companyId, moment(date));
    const totalHolidays = await getTotalHolidaysInMonth(company?.companyId, moment(date));
    const totalMonthDays = await getTotalDaysInMonth(moment(date));

    let companyWorkingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;

    let workingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;

    if (result?.length) {
      for (let usr of result) {
        usr = usr.toJSON();

        const joiningDate = await findJoiningDate(company?.companyId, usr?.userId);

        let start = moment(joiningDate);
        const endOfMonth = moment(date).clone().endOf("month");

        if (start.isBetween(moment(date).startOf("month"))) {
          start = moment(date);

          const filteredNonWorkingDays = totalNonWorkingDays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));

          const filteredHolidays = totalHolidays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));
          const daysFromStartDate = endOfMonth.diff(start, "days") + 1;

          workingDays = daysFromStartDate - filteredNonWorkingDays.length - filteredHolidays.length;

          if (workingDays > companyWorkingDays) {
            workingDays = companyWorkingDays;
          }
        }

        const leaveData = await calculateLeave(usr.leaveData, date, endOfMonth, usr?.userId, company, companyWorkingDays, workingDays);
        usr.leaveData = leaveData.leaveDetails;
        usr.monthlyLeaveData = leaveData.monthlyLeaveData;
        resultFinal.push(usr);
      }
    }
    return res.status(200).json({
      status: 200,
      data: resultFinal,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLeave = async (req, res) => {
  const leaveId = req.params.id;
  try {
    if (!leaveId) {
      return res.status(400).send({ error: "Leave Id Not Found" });
    }
    const leave = await Leave.findOne({
      where: {
        leaveId: leaveId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: LeaveTypeMaster,
          as: "leaveType",
          attributes: ["name", "isLateLeaveMinusInSalary"],
        },
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName"],
        },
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
    });
    return res.status(200).json({ status: 200, data: leave });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getTodayLeave = async (req, res) => {
  try {
    const authUser = req?.user;

    const timezone = authUser?.companyDetail?.timeZone || "Asia/Kolkata"; // default timezone

    const todayStart = moment().tz(timezone).startOf("day").toDate();
    const todayEnd = moment().tz(timezone).endOf("day").toDate();

    const leave = await Leave.findAll({
      where: {
        userId: req?.user?.userId,
        status: true,
        companyId: req?.user?.companyId,
        leaveStatus: "accepted",
        fromDate: {
          [Op.between]: [todayStart, todayEnd],
        },
        toDate: {
          [Op.between]: [todayStart, todayEnd],
        },
      },
    });

    return res.status(200).json({ status: 200, data: leave });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getNonworkingDaysAndHolidays = async (req, res) => {
  try {
    const nonWorkingDays = await NonWorkingDay.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      attributes: ["date"],
    });

    const holidays = await Holiday.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      attributes: ["date"],
    });

    return res.status(200).json({
      status: 200,
      data: [...nonWorkingDays, ...holidays],
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLeaveRemainingDays = async (req, res) => {
  try {
    const authUser = req?.user;
    const leaveTypeId = req?.params?.leaveTypeId;
    const companyId = req?.user?.companyId;
    const userId = authUser.userId;
    const leavePolicy = authUser?.companyDetail?.leavePolicy;
    const workYear = authUser?.companyDetail?.workingYear;
    const fromDate = req?.query?.fromDate ? new Date(req?.query?.fromDate) : null;
    const toDate = req?.query?.toDate ? new Date(req?.query?.toDate) : null;

    const finalResult = await this.countRemainingLeaveDays(authUser, leaveTypeId, fromDate, toDate);
    // // Get leave type details for total leave days allowed
    // const leaveTypeDetail = await LeaveTypeMaster.findOne({
    //   where: { leaveTypeId: leaveTypeId },
    // });

    // const totalGivenLeaveDays = leaveTypeDetail?.days;

    // // If fromDate and toDate are provided, check if they span multiple months
    // if (fromDate && toDate) {
    //   const fromMonth = fromDate.getMonth();
    //   const fromYear = fromDate.getFullYear();
    //   const toMonth = toDate.getMonth();
    //   const toYear = toDate.getFullYear();

    //   // If dates span multiple months
    //   if (fromMonth !== toMonth || fromYear !== toYear) {
    //     let monthWiseBalance = {};

    //     // Calculate remaining days for each month
    //     const currentDate = new Date(fromDate);
    //     while (currentDate <= toDate) {
    //       const monthStart = new Date(
    //         currentDate.getFullYear(),
    //         currentDate.getMonth(),
    //         1
    //       );
    //       const monthEnd = new Date(
    //         currentDate.getFullYear(),
    //         currentDate.getMonth() + 1,
    //         0
    //       );
    //       const monthKey = moment(currentDate).format("YYYY-MM");

    //       // Initialize remaining days for this month
    //       let remainingDays = parseFloat(totalGivenLeaveDays);

    //       let query = {
    //         status: true,
    //         companyId: companyId,
    //         userId: userId,
    //         leaveStatus: { [Op.notIn]: ["rejected", "regularized"] },
    //       };

    //       let include = [
    //         {
    //           model: LeaveTypeMaster,
    //           as: "leaveType",
    //           attributes: ["name", "leaveTypeId", "days"],
    //           where: { leaveTypeId: leaveTypeId },
    //         },
    //         {
    //           model: User,
    //           as: "userName",
    //           attributes: ["firstName", "lastName", "userId"],
    //         },
    //       ];

    //       // Adjust the query based on the leave policy
    //       if (leavePolicy === "monthly") {
    //         query["fromDate"] = { [Op.between]: [monthStart, monthEnd] };
    //         query["toDate"] = { [Op.between]: [monthStart, monthEnd] };
    //       }
    //       if (leavePolicy === "yearly") {
    //         const result = await getWorkingYearDate(currentDate, workYear);
    //         query["fromDate"] = {
    //           [Op.between]: [result?.sDate, result?.eDate],
    //         };
    //         query["toDate"] = { [Op.between]: [result?.sDate, result?.eDate] };
    //       }

    //       // Handle late leave minus in salary case
    //       if (leaveTypeDetail?.isLateLeaveMinusInSalary) {
    //         include = [
    //           {
    //             model: LeaveTypeMaster,
    //             as: "leaveType",
    //             attributes: ["name", "leaveTypeId", "days"],
    //             where: { leaveTypeId: leaveTypeId },
    //             required: false,
    //           },
    //           {
    //             model: User,
    //             as: "userName",
    //             attributes: ["firstName", "lastName", "userId"],
    //           },
    //         ];
    //         query["isLateLeaveMinusInSalary"] = true;

    //         const joiningDateRes = await findJoiningDate(companyId, userId);
    //         const workingYear = await getWorkingYear(
    //           moment(currentDate),
    //           workYear
    //         );

    //         if (workingYear === joiningDateRes?.year) {
    //           if (leavePolicy === "yearly") {
    //             if (workYear === "calender") {
    //               let months = 12 - joiningDateRes.month;
    //               const finalDays = (remainingDays * months) / 12;
    //               remainingDays =
    //                 Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25
    //                   ? Math.floor(finalDays) + 0.5
    //                   : Math.round(finalDays);
    //             }
    //             if (workYear === "accounting") {
    //               let findMonth = joiningDateRes.month;
    //               if (findMonth >= 4 && findMonth <= 12) {
    //                 findMonth = findMonth - 3;
    //               } else if (findMonth <= 3) {
    //                 findMonth = findMonth + 9;
    //               }
    //               let months = 12 - findMonth;
    //               const finalDays = (remainingDays * months) / 12;
    //               remainingDays =
    //                 Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25
    //                   ? Math.floor(finalDays) + 0.5
    //                   : Math.round(finalDays);
    //             }
    //           }
    //         }
    //       } else {
    //         query["isLateLeaveMinusInSalary"] = false;
    //       }

    //       // Fetch the leaves taken by the user for the current month
    //       const leaves = await Leave.findAll({
    //         where: query,
    //         include: include,
    //       });

    //       // Subtract totalLeaveDays for each leave entry from the total allowed leave days
    //       if (leaves.length) {
    //         for (const leave of leaves) {
    //           if (leave?.isRegularizedByHoliday) {
    //             const totalLeaveDaysSum = await RegularizeHolidayLeave.sum(
    //               "totalLeaveDays",
    //               {
    //                 where: {
    //                   userId: leave?.userId,
    //                   companyId: leave?.companyId,
    //                   leaveDate: {
    //                     [Op.gte]: leave?.fromDate,
    //                     [Op.lt]: moment(leave?.toDate)
    //                       .add(1, "day")
    //                       .format("YYYY-MM-DD"),
    //                   },
    //                   status: true,
    //                 },
    //               }
    //             );
    //             remainingDays -=
    //               parseFloat(leave.totalLeaveDays) -
    //               parseFloat(totalLeaveDaysSum);
    //           } else {
    //             remainingDays -= parseFloat(leave.totalLeaveDays);
    //           }
    //         }
    //       }

    //       // Store the remaining days for this month
    //       monthWiseBalance[monthKey] = {
    //         month: moment(currentDate).format("MMMM YYYY"),
    //         remainingDays: remainingDays,
    //         totalDays: totalGivenLeaveDays,
    //       };

    //       // Move to next month
    //       currentDate.setMonth(currentDate.getMonth() + 1);
    //       currentDate.setDate(1);
    //     }

    //     return res.status(200).json({
    //       status: 200,
    //       data: monthWiseBalance,
    //     });
    //   }
    // }

    // // Original logic for single month
    // let query = {
    //   status: true,
    //   companyId: companyId,
    //   userId: userId,
    //   leaveStatus: { [Op.notIn]: ["rejected", "regularized"] },
    // };

    // let include = [
    //   {
    //     model: LeaveTypeMaster,
    //     as: "leaveType",
    //     attributes: ["name", "leaveTypeId", "days"],
    //     where: { leaveTypeId: leaveTypeId },
    //   },
    //   {
    //     model: User,
    //     as: "userName",
    //     attributes: ["firstName", "lastName", "userId"],
    //   },
    // ];

    // const date = fromDate || new Date();
    // const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    // const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    // if (leavePolicy === "monthly") {
    //   query["fromDate"] = { [Op.between]: [startOfMonth, endOfMonth] };
    //   query["toDate"] = { [Op.between]: [startOfMonth, endOfMonth] };
    // }
    // if (leavePolicy === "yearly") {
    //   const result = await getWorkingYearDate(date, workYear);
    //   query["fromDate"] = { [Op.between]: [result?.sDate, result?.eDate] };
    //   query["toDate"] = { [Op.between]: [result?.sDate, result?.eDate] };
    // }

    // if (leaveTypeDetail?.isLateLeaveMinusInSalary) {
    //   include = [
    //     {
    //       model: LeaveTypeMaster,
    //       as: "leaveType",
    //       attributes: ["name", "leaveTypeId", "days"],
    //       where: { leaveTypeId: leaveTypeId },
    //       required: false,
    //     },
    //     {
    //       model: User,
    //       as: "userName",
    //       attributes: ["firstName", "lastName", "userId"],
    //     },
    //   ];
    //   query["isLateLeaveMinusInSalary"] = true;

    //   const joiningDateRes = await findJoiningDate(companyId, userId);
    //   const workingYear = await getWorkingYear(moment(date), workYear);
    //   if (workingYear === joiningDateRes?.year) {
    //     if (leavePolicy === "yearly") {
    //       if (workYear === "calender") {
    //         let months = 12 - joiningDateRes.month;
    //         const finalDays = (remainingDays * months) / 12;
    //         remainingDays =
    //           Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25
    //             ? Math.floor(finalDays) + 0.5
    //             : Math.round(finalDays);
    //       }
    //       if (workYear === "accounting") {
    //         let findMonth = joiningDateRes.month;
    //         if (findMonth >= 4 && findMonth <= 12) {
    //           findMonth = findMonth - 3;
    //         } else if (findMonth <= 3) {
    //           findMonth = findMonth + 9;
    //         }
    //         let months = 12 - findMonth;
    //         const finalDays = (remainingDays * months) / 12;
    //         remainingDays =
    //           Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25
    //             ? Math.floor(finalDays) + 0.5
    //             : Math.round(finalDays);
    //       }
    //     }
    //   }
    // } else {
    //   query["isLateLeaveMinusInSalary"] = false;
    // }

    // const leaves = await Leave.findAll({
    //   where: query,
    //   include: include,
    // });

    // let remainingDays = parseFloat(totalGivenLeaveDays);
    // if (leaves.length) {
    //   for (const leave of leaves) {
    //     if (leave?.isRegularizedByHoliday) {
    //       const totalLeaveDaysSum = await RegularizeHolidayLeave.sum(
    //         "totalLeaveDays",
    //         {
    //           where: {
    //             userId: leave?.userId,
    //             companyId: leave?.companyId,
    //             leaveDate: {
    //               [Op.gte]: leave?.fromDate,
    //               [Op.lt]: moment(leave?.toDate)
    //                 .add(1, "day")
    //                 .format("YYYY-MM-DD"),
    //             },
    //             status: true,
    //           },
    //         }
    //       );
    //       remainingDays -=
    //         parseFloat(leave.totalLeaveDays) - parseFloat(totalLeaveDaysSum);
    //     } else {
    //       remainingDays -= parseFloat(leave.totalLeaveDays);
    //     }
    //   }
    // }

    // // For single month, return in the same format as multi-month
    // const monthKey = moment(date).format("YYYY-MM");
    return res.status(200).json({
      status: 200,
      data: finalResult?.data,
    });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createLeave = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.leaveTypeId && data?.fromDate && data?.toDate && data?.reason)) {
      return res.status(400).send({ error: "All input is required" });
    }

    if (req?.files?.leaveAttachment?.length) {
      data.leaveAttachment = req.files.leaveAttachment[0].location;
    }

    // Check if the user has an existing leave with status "accepted" or "pending"

    const fromDate = new Date(req.body.fromDate);
    const toDate = new Date(req.body.toDate);

    const existingLeaves = await Leave.findAll({
      where: {
        userId: req.user.userId,
        status: true,
        leaveStatus: ["accepted", "pending"],
        [Op.or]: [
          {
            fromDate: {
              [Op.between]: [fromDate, toDate],
            },
          },
          {
            toDate: {
              [Op.between]: [fromDate, toDate],
            },
          },
          {
            [Op.and]: [
              {
                fromDate: {
                  [Op.lte]: fromDate,
                },
              },
              {
                toDate: {
                  [Op.gte]: toDate,
                },
              },
            ],
          },
        ],
      },
    });

    // Now check each existing leave for compatibility with the new one
    let conflictingLeave = null;

    for (let leave of existingLeaves) {
      const sameDay =
        moment(fromDate).startOf("day").isSame(moment(leave.fromDate).startOf("day")) &&
        moment(leave.fromDate).startOf("day").isSame(moment(leave.toDate).startOf("day")) &&
        moment(fromDate).startOf("day").isSame(moment(toDate).startOf("day"));

      if (sameDay && leave.totalLeaveDays === "0.5" && data.totalLeaveDays === "0.5") {
        // Check if they're opposite half-days

        if (
          (leave?.isFirstHalf.toString() === "true" && data?.isSecondHalf.toString() === "true") ||
          (leave?.isSecondHalf.toString() === "true" && data?.isFirstHalf.toString() === "true")
        ) {
          console.log(" in if ");
          continue; // allowed — opposite half on same day
        }
      }

      // Conflict in other cases
      conflictingLeave = leave;
      break;
    }

    if (conflictingLeave) {
      return res.status(400).send({
        error: "You have already applied for leave within the specified date range.",
        conflictingLeave,
      });
    }

    const user = await User.findOne({
      where: { companyId: req?.user?.companyId, userId: req?.user?.userId },
      isAdmin: false,

      include: [
        {
          model: EmployeeWorkDetail,
          as: "employeeWorkDetails",
          attributes: ["isSandwichLeave"],
        },
      ],
    });

    // sendwich leave logic
    if (!user?.employeeWorkDetails?.isSandwichLeave) {
      const date = moment(data?.fromDate).startOf("day").toDate(); // Start of the previous day
      const endDate = moment(data?.toDate).endOf("day").toDate(); // End of the previous day
      // Fetch non-working days and holidays for the company
      const nonWorkingDays = await NonWorkingDay.findAll({
        where: {
          status: true,
          companyId: req?.user?.companyId,
          date: {
            [Op.between]: [date, endDate], // Match the date for yesterday
          },
        },
        attributes: ["date"],
        raw: true,
      });

      const holidays = await Holiday.findAll({
        where: {
          status: true,
          companyId: req?.user?.companyId,
          date: {
            [Op.between]: [date, endDate], // Match the date for yesterday
          },
        },
        attributes: ["date"],
        raw: true,
      });

      // Combine non-working days and holidays into one array
      const allNonWorkingDates = [...nonWorkingDays.map((day) => moment(day.date).format("YYYY-MM-DD")), ...holidays.map((day) => moment(day.date).format("YYYY-MM-DD"))];

      // Use Set to remove duplicate dates
      const uniqueNonWorkingDates = Array.from(new Set(allNonWorkingDates));

      // Count unique non-working days
      const nonWorkingDayCount = uniqueNonWorkingDates.length;

      data.sandwichLeaveDays = nonWorkingDayCount;
    }

    data.createdBy = data.userId = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const adminUser = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
    });
    const newLeave = await Leave.create(data);
    const notificationObj = {};
    notificationObj.senderId = req?.user?.userId;
    notificationObj.receiverId = adminUser?.userId;
    notificationObj.link = `/leaveRequest`;
    notificationObj.description = `${req?.user?.firstName || ""} ${req?.user?.lastName || ""} has applied for leave`;
    notificationObj.heading = "Leave Request";
    notificationObj.priorityId = 2;
    notificationObj.type = "leave";
    notificationObj.date = new Date();
    notificationObj.companyId = req?.user?.companyId;
    addNotification(notificationObj, req);

    let usersIds = await User.findAll({
      where: {
        companyId: req?.user?.companyId,
        [Op.or]: [{ userId: data?.reportTo }, { isHr: true }],
      },
    });

    if (usersIds?.length) {
      for (const userId of usersIds) {
        const notificationReportToObj = {};
        notificationReportToObj.senderId = req?.user?.userId;
        notificationReportToObj.receiverId = userId?.dataValues?.userId;
        notificationReportToObj.link = `/leaveRequest`;
        notificationReportToObj.description = `${req?.user?.firstName || ""} ${req?.user?.lastName || ""} has applied for leave`;
        notificationReportToObj.heading = "Leave Request";
        notificationReportToObj.priorityId = 2;
        notificationReportToObj.type = "leave";
        notificationReportToObj.date = new Date();
        notificationReportToObj.companyId = req?.user?.companyId;
        addNotification(notificationReportToObj, req);
      }
    }

    // for admin mail send
    await sendLeaveMail(
      req,
      {
        employee_name: `${req?.user?.firstName} ${req?.user?.lastName || ""}`,
        leave_reason: data?.reason,
        fromDate: moment(data?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(data?.toDate).format("DD/MM/YYYY"),
        email: adminUser?.email,
      },
      "leave_application",
      req?.user?.companyId
    );
    // for hr and reporting person mail send
    if (usersIds?.length) {
      for (const userId of usersIds) {
        await sendLeaveMail(
          req,
          {
            employee_name: `${req?.user?.firstName} ${req?.user?.lastName || ""}`,
            leave_reason: data?.reason,
            fromDate: moment(data?.fromDate).format("DD/MM/YYYY"),
            toDate: moment(data?.toDate).format("DD/MM/YYYY"),
            email: userId?.email,
          },
          "leave_application",
          req?.user?.companyId
        );
      }
    }

    const dataDate = new Date(data?.fromDate);
    const todayDate = new Date(); // Assuming today's date without time component

    // Set time to 00:00:00 to only compare the dates (ignoring time)
    todayDate.setHours(0, 0, 0, 0);

    if (dataDate < todayDate) {
      await reGenerateEmployeeSalaryAfterLeaveRegularize(newLeave?.userId, moment(newLeave?.fromDate).startOf("day"), newLeave?.companyId, req);
    }

    return res.status(200).json({ status: 200, data: newLeave });
  } catch (error) {
    console.error("Error creating leave:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateLeave = async (req, res) => {
  const leaveId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.leaveTypeId && data?.fromDate && data?.toDate && data?.reportTo && data?.reason)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const leave = await Leave.findByPk(leaveId);
    if (!leave) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    if (req?.files?.leaveAttachment?.length) {
      data.leaveAttachment = req.files.leaveAttachment[0].location;
    }

    // Check if the user has an existing leave with status "accepted" or "pending"
    const existingLeave = await Leave.findOne({
      where: {
        leaveId: { [Op.ne]: leaveId },
        status: true,
        userId: req?.user?.userId,
        leaveStatus: ["accepted", "pending"], // Check for accepted or pending leaves
        [Op.or]: [
          {
            fromDate: {
              [Op.between]: [data?.fromDate, data?.toDate],
            },
          },
          {
            toDate: {
              [Op.between]: [data?.fromDate, data?.toDate],
            },
          },
          {
            [Op.and]: [
              {
                fromDate: {
                  [Op.lte]: data?.fromDate,
                },
              },
              {
                toDate: {
                  [Op.gte]: data?.toDate,
                },
              },
            ],
          },
        ],
      },
    });

    if (existingLeave) {
      return res.status(400).send({
        error: "You have already applied for leave within the specified date range.",
        existingLeave,
      });
    }

    const todayDate = moment().format("YYYY-MM-DD"); // "YYYY-MM-DD"
    const leaveFromDate = moment(leave.fromDate).format("YYYY-MM-DD"); // "YYYY-MM-DD"

    if (todayDate <= leaveFromDate) {
      const user = await User.findOne({
        where: { companyId: req?.user?.companyId, userId: req?.user?.userId },
        isAdmin: false,

        include: [
          {
            model: EmployeeWorkDetail,
            as: "employeeWorkDetails",
            attributes: ["isSandwichLeave"],
          },
        ],
      });

      // sendwich leave logic
      if (!user?.employeeWorkDetails?.isSandwichLeave) {
        const startDate = moment(data?.fromDate).startOf("day").toDate(); // Start of the previous day
        const endDate = moment(data?.toDate).endOf("day").toDate(); // End of the previous day
        // Fetch non-working days and holidays for the company
        const nonWorkingDays = await NonWorkingDay.findAll({
          where: {
            status: true,
            companyId: req?.user?.companyId,
            date: {
              [Op.between]: [startDate, endDate], // Match the date for yesterday
            },
          },
          attributes: ["date"],
          raw: true,
        });

        const holidays = await Holiday.findAll({
          where: {
            status: true,
            companyId: req?.user?.companyId,
            date: {
              [Op.between]: [startDate, endDate], // Match the date for yesterday
            },
          },
          attributes: ["date"],
          raw: true,
        });

        // Combine non-working days and holidays into one array
        const allNonWorkingDates = [...nonWorkingDays.map((day) => moment(day.date).format("YYYY-MM-DD")), ...holidays.map((day) => moment(day.date).format("YYYY-MM-DD"))];

        // Use Set to remove duplicate dates
        const uniqueNonWorkingDates = Array.from(new Set(allNonWorkingDates));

        // Count unique non-working days
        const nonWorkingDayCount = uniqueNonWorkingDates.length;

        data.sandwichLeaveDays = nonWorkingDayCount;
      }

      data.updatedBy = req?.user?.userId;

      const updatedLeave = await Leave.update(data, {
        where: {
          leaveId: leaveId,
        },
      }).then(() => {
        return Leave.findByPk(leaveId, {
          include: [
            {
              model: LeaveTypeMaster,
              as: "leaveType",
              attributes: ["name"],
            },
            {
              model: User,
              as: "userName",
              attributes: ["firstName", "lastName"],
            },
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
        });
      });

      // Email replacements
      const replacements = {
        company_logo: req?.user?.companyDetail?.logoImage,
        company_name: req?.user?.companyDetail?.name,
        employee_name: updatedLeave?.createdByUser?.firstName + " " + updatedLeave?.createdByUser?.lastName,
        type_of_leave: updatedLeave?.leaveType.name,
        fromDate: moment(leave?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(leave?.toDate).format("DD/MM/YYYY"),
        newFromDate: moment(updatedLeave?.fromDate).format("DD/MM/YYYY"),
        newToDate: moment(updatedLeave?.toDate).format("DD/MM/YYYY"),
        reason: updatedLeave?.reason,
      };

      // Send emails to SuperAdmins and CRM users
      await sendEmailNotification(
        "leave_update_AN", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ isAdmin: true }, { isHr: true }, { userId: updatedLeave?.reportTo }], // User type conditions
        req
      );

      // Send emails to Admin users
      await sendEmailNotification(
        "leave_update_EN", // Email template ID for Admins
        req?.user?.companyId,
        replacements,
        [{ userId: updatedLeave?.userId }], // User type conditions
        req
      );

      let userList = [updatedLeave?.reportTo, updatedLeave?.userId];

      let userIds = await User.findAll({
        where: {
          [Op.or]: [{ userId: userList }, { isHr: true }, { isAdmin: true }],
        },
      });

      let leaveUser = await User.findOne({
        where: {
          userId: updatedLeave?.userId,
        },
      });

      let updateLeaveUser = await User.findOne({
        where: {
          userId: req?.user?.userId,
        },
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationReportToObj = {};
          notificationReportToObj.senderId = req?.user?.userId;
          notificationReportToObj.receiverId = userId?.dataValues?.userId;
          notificationReportToObj.link = `/leaveRequest`;
          notificationReportToObj.description = `${leaveUser?.dataValues?.firstName || ""} ${leaveUser?.dataValues?.lastName || ""} leave request has been updated by ${
            updateLeaveUser?.dataValues?.firstName || ""
          } ${updateLeaveUser?.dataValues?.lastName || ""} `;
          notificationReportToObj.heading = "Leave Request";
          notificationReportToObj.priorityId = 2;
          notificationReportToObj.type = "leave";
          notificationReportToObj.date = new Date();
          notificationReportToObj.companyId = req?.user?.companyId;
          addNotification(notificationReportToObj, req);
        }
      }

      return res.status(200).json({ status: 200, data: updatedLeave });
    } else {
      return res.status(200).json({ status: 500, error: "" });
    }
  } catch (error) {
    console.error("Error update leave:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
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

module.exports.updateLeaveStatus = async (req, res) => {
  const leaveId = req.params.id;
  const leaveStatus = req?.params?.leaveStatus;
  try {
    let data = req?.body;

    if (!data) {
      return res.status(400).send({ error: "Leave Status is required/invalid" });
    }
    const leave = await Leave.findByPk(leaveId);
    if (!leave) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data["updatedBy"] = req?.user?.userId;
    if (leaveStatus === "accepted") {
      const findRegularization = await RegularizeHolidayLeave.findOne({
        where: {
          leaveId: leaveId,
          isLeaveAccepted: false,
        },
      });

      if (findRegularization) {
        findRegularization.isLeaveAccepted = true;
        await findRegularization.save();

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
          leave_date: moment(leave?.fromDate).format("DD/MM/YYYY"),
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
      }
    } else {
      const updateRegularizeHolidayLeave = await RegularizeHolidayLeave.update(
        { status: false },
        {
          where: {
            leaveId: leaveId,
            isLeaveAccepted: false,
          },
        }
      );
    }

    const updatedLeave = await Leave.update(data, {
      where: {
        leaveId: leaveId,
      },
    }).then(() => {
      return Leave.findByPk(leaveId, {
        include: [
          {
            model: LeaveTypeMaster,
            as: "leaveType",
            attributes: ["name"],
          },
          {
            model: User,
            as: "userName",
            attributes: ["firstName", "lastName"],
          },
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
      });
    });
    const heading = leaveStatus === "accepted" ? "Leave Approved" : "Leave Rejected";
    const desc = leaveStatus === "accepted" ? `approved` : `rejected`;
    const notificationObj = {};
    notificationObj.senderId = req?.user?.userId;
    notificationObj.receiverId = leave?.userId;
    notificationObj.link = `/leaveRequest`;
    notificationObj.description = `${updatedLeave?.userName?.firstName} ${updatedLeave?.userName?.lastName}'s leave request for ${moment(leave?.fromDate).format(
      "DD/MM/YYYY"
    )} to ${moment(leave?.toDate).format("DD/MM/YYYY")} has been ${desc} by ${req?.user?.firstName || ""} ${req?.user?.lastName || ""}`;
    notificationObj.heading = heading;
    notificationObj.priorityId = 2;
    notificationObj.type = "leave";
    notificationObj.date = new Date();
    notificationObj.companyId = req?.user?.companyId;
    addNotification(notificationObj, req);
    const user = await User.findOne({ where: { userId: leave?.userId } });
    const templateId = leaveStatus === "accepted" ? "leave_approval" : "leave_rejection";
    const companyId = req?.user?.companyId;
    let leaveReason = "";
    if (req?.user?.isAdmin) {
      leaveReason = updatedLeave?.adminReason;
    } else if (req?.user?.isHr) {
      leaveReason = updatedLeave?.hrReason;
    } else {
      leaveReason = updatedLeave?.managerReason;
    }
    await sendLeaveMail(
      req,
      {
        employee_name: `${user?.firstName} ${user?.lastName || ""}`,
        leave_reason: leaveReason,
        leave_type: updatedLeave?.leaveType?.name,
        fromDate: moment(updatedLeave?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(updatedLeave?.toDate).format("DD/MM/YYYY"),
        email: user?.email,
        approval_name: `${req?.user?.firstName} ${req?.user?.lastName || ""}`,
      },
      templateId,
      companyId
    );
    return res.status(200).json({ status: 200, data: updatedLeave });
  } catch (error) {
    console.error("Error update leave:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateRegularizationRequest = async (req, res) => {
  const leaveId = req.params.id;
  const regularizeStatus = req?.params?.regularizeStatus;
  try {
    if (!regularizeStatus) {
      return res.status(400).send({ error: "regularize Status is required/invalid" });
    }
    let data = { regularizeStatus: regularizeStatus };

    const leave = await Leave.findByPk(leaveId);
    if (!leave) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data["updatedBy"] = req?.user?.userId;
    data["regularizeLeaveApprovedBy"] = req?.user?.userId;
    if (regularizeStatus === "accepted" && !leave?.isNormalLeave) {
      data["leaveStatus"] = "rejected";
    } else if (regularizeStatus === "accepted" && leave?.isNormalLeave) {
      data["leaveStatus"] = "regularized";
    }

    // normal leave regulize==
    if (regularizeStatus === "accepted") {
      let leaveUser = await User.findOne({
        where: {
          userId: leave?.userId,
        },
      });

      // Email replacements
      const replacements = {
        company_logo: req?.user?.companyDetail?.logoImage,
        company_name: req?.user?.companyDetail?.name,
        employee_name: leaveUser?.firstName + " " + leaveUser?.lastName,
        fromDate: moment(leave?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(leave?.toDate).format("DD/MM/YYYY"),
        approver_name: req?.user?.firstName + " " + req?.user?.lastName,
      };

      // for send mail to leave user
      await sendEmailNotification(
        "Leave_Regularization_Approve_Employee", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ userId: leave?.userId }], // User type conditions
        req
      );

      // for hr,admin,repoerting person
      await sendEmailNotification(
        "Leave_Regularization_Approve_Other", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ isAdmin: true }, { isHr: true }, { userId: leave?.reportTo }], // User type conditions
        req
      );
    }

    if (regularizeStatus === "rejected") {
      let leaveUser = await User.findOne({
        where: {
          userId: leave?.userId,
        },
      });

      // Email replacements
      const replacements = {
        company_logo: req?.user?.companyDetail?.logoImage,
        company_name: req?.user?.companyDetail?.name,
        employee_name: leaveUser?.firstName + " " + leaveUser?.lastName,
        fromDate: moment(leave?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(leave?.toDate).format("DD/MM/YYYY"),
        rejector_name: req?.user?.firstName + " " + req?.user?.lastName,
      };

      // for send mail to leave user
      await sendEmailNotification(
        "Leave_Regularization_Reject_Employee", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ userId: leave?.userId }], // User type conditions
        req
      );

      // for hr,admin,repoerting person
      await sendEmailNotification(
        "Leave_Regularization_Reject_Other", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ isAdmin: true }, { isHr: true }, { userId: leave?.reportTo }], // User type conditions
        req
      );
    }

    const updatedLeave = await Leave.update(data, {
      where: {
        leaveId: leaveId,
      },
    }).then(() => {
      return Leave.findByPk(leaveId);
    });

    await reGenerateEmployeeSalaryAfterLeaveRegularize(leave?.userId, leave?.fromDate, leave?.companyId, req);

    return res.status(200).json({ status: 200, data: updatedLeave });
  } catch (error) {
    console.error("Error update leave regularize Status :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.createRegularizationRequest = async (req, res) => {
  const leaveId = req.params.id;
  try {
    let data = req?.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data" });
    }
    const leave = await Leave.findByPk(leaveId);
    if (!leave) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.isRegularize = true;
    data["updatedBy"] = req?.user?.userId;

    const updatedLeave = await Leave.update(data, {
      where: {
        leaveId: leaveId,
      },
    }).then(() => {
      return Leave.findByPk(leaveId);
    });

    let user = await User.findOne({
      where: {
        userId: updatedLeave?.userId,
      },
    });

    if (updatedLeave?.isNormalLeave) {
      // Email replacements
      const replacements = {
        company_logo: req?.user?.companyDetail?.logoImage,
        company_name: req?.user?.companyDetail?.name,
        employee_name: user?.firstName + " " + user?.lastName,
        fromDate: moment(leave?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(leave?.toDate).format("DD/MM/YYYY"),
        reason: updatedLeave?.regularizeReason,
      };

      // Send emails to SuperAdmins and CRM users
      await sendEmailNotification(
        "Leave_Regularization_Request", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ isAdmin: true }, { isHr: true }], // User type conditions
        req
      );
    }

    if (!updatedLeave?.isNormalLeave) {
      const { dsrFillTime, startTime, signOutTime } = await this.getAllDeatilsForDsrandAttandenceInformation(leave?.userId, leave, req);

      console.log(dsrFillTime, startTime, signOutTime, "dsrFillTime, startTime, signOutTime");

      // Email replacements
      const replacements = {
        company_logo: req?.user?.companyDetail?.logoImage,
        company_name: req?.user?.companyDetail?.name,
        employee_name: user?.firstName + " " + user?.lastName,
        fromDate: moment(leave?.fromDate).format("DD/MM/YYYY"),
        toDate: moment(leave?.toDate).format("DD/MM/YYYY"),
        dsrFillTime: dsrFillTime,
        startTime: startTime,
        signOutTime: signOutTime,
        reason: updatedLeave?.regularizeReason,
      };

      // Send emails to SuperAdmins and CRM users
      await sendEmailNotification(
        "Leave_Regularization_Request_Other", // Email template ID for SuperAdmins
        req?.user?.companyId,
        replacements,
        [{ isAdmin: true }, { isHr: true }], // User type conditions
        req
      );
    }

    await reGenerateEmployeeSalaryAfterLeaveRegularize(leave?.userId, leave?.fromDate, leave?.companyId, req);

    return res.status(200).json({ status: 200, data: updatedLeave });
  } catch (error) {
    console.error("Error Regularization Request:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllDeatilsForDsrandAttandenceInformation = async (userId, leave, req) => {
  try {
    const user = await User.findOne({
      where: { companyId: req?.user?.companyId, userId: userId },
      isAdmin: false,

      include: [
        {
          model: EmployeeWorkDetail,
          as: "employeeWorkDetails",
          attributes: ["workingHr", "graceTime", "isLateMark", "monthlyLateMarkAllow", "shiftStartTime", "isShiftEndNextDay"],
        },
      ],
    });

    const employeeWorkDetail = user?.employeeWorkDetails;
    const { isShiftEndNextDay } = employeeWorkDetail;

    const previousDayAttendance = await Attendance.findAll({
      where: {
        userId: userId,
        loginTime: {
          [Op.gte]: moment(leave?.fromDate).startOf("day").toDate(),
          [Op.lte]: moment(leave?.fromDate).endOf("day").toDate(),
        },
      },
      attributes: [[sequelize.fn("MIN", sequelize.col("loginTime")), "minLoginTime"]],
      raw: true,
    });

    const { minLoginTime } = previousDayAttendance[0];

    let maxLogoutTime; // Declare maxLogoutTime variable

    if (isShiftEndNextDay) {
      // Get the next day's logout time if the shift ends the next day
      const nextDayAttendance = await Attendance.findAll({
        where: {
          userId: userId,
          loginTime: {
            [Op.gte]: moment(leave?.fromDate).add(1, "days").startOf("day").toDate(),
            [Op.lte]: moment(leave?.fromDate).add(1, "days").endOf("day").toDate(),
          },
        },
        attributes: [[sequelize.fn("MAX", sequelize.col("logoutTime")), "maxLogoutTime"]],
        raw: true,
      });

      maxLogoutTime = nextDayAttendance[0]?.maxLogoutTime;
    } else {
      // If not ending next day, use the previous day's attendance to get maxLogoutTime
      const previousDayLogoutTime = await Attendance.findAll({
        where: {
          userId: userId,
          loginTime: {
            [Op.gte]: moment(leave?.fromDate).startOf("day").toDate(),
            [Op.lte]: moment(leave?.fromDate).endOf("day").toDate(),
          },
        },
        attributes: [[sequelize.fn("MAX", sequelize.col("logoutTime")), "maxLogoutTime"]],
        raw: true,
      });

      maxLogoutTime = previousDayLogoutTime[0]?.maxLogoutTime;

      console.log(maxLogoutTime, "maxLogoutTime else");
    }

    // for dsrFillTime
    let dsrTime = await EmployeeDSR.findAll({
      where: {
        userId: userId, // Assuming leave.userId exists
        date: {
          [Op.gte]: moment(leave?.fromDate, "YYYY-MM-DD").startOf("day").toDate(), // Start from the beginning of the provided date
          [Op.lt]: moment(leave?.fromDate, "YYYY-MM-DD").endOf("day").toDate(), // End at the end of the provided date
        },
      },
    });

    let dsrFillTime = this.sumDsrTimeByEmployeeIndividual(dsrTime);
    let startTime = "00:00";
    let signOutTime = "00:00";
    startTime = minLoginTime ? moment(minLoginTime).tz(req?.user?.companyDetail?.timeZone).format("HH:mm") : "-";
    signOutTime = maxLogoutTime ? moment(maxLogoutTime).tz(req?.user?.companyDetail?.timeZone).format("HH:mm") : "-";
    console.log(dsrFillTime, startTime, signOutTime, "dsrFillTime, startTime, signOutTime ");

    return { dsrFillTime, startTime, signOutTime };
  } catch (error) {
    console.error("Error Regularization Request: getAllDeatilsForDsrandAttandenceInformation", error);
  }
};

module.exports.sumDsrTimeByEmployeeIndividual = (records) => {
  let sumTime = 0;

  // Sum up the time in minutes
  records.forEach((record) => {
    if (record.timeSummary) {
      sumTime += timeToMinutes(record.timeSummary); // Add actual time worked in minutes
    }
  });

  // Convert total time from minutes to hours and minutes
  const hours = Math.floor(sumTime / 60); // Get the hours
  const minutes = sumTime % 60; // Get the remaining minutes

  // Format the result as 'HH:MM'
  const formattedTime = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

  return formattedTime;
};

const sendLeaveMail = async (req, data, templateId, companyId) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailTemplate.findOne({
      where: {
        templateStatus: true,
        templateId: templateId,
        companyId: companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: templateId,
          isEmailMasterTemplate: true,
          status: true,
          isActive: true,
        },
      });

      // // Clone and create a company-specific template
      // let data = JSON.parse(JSON.stringify(sampleData));
      // delete data.id;
      // data.createdBy = data.updatedBy = req?.user?.userId;
      // data.companyId = companyId;

      // const ipv4Address = getIpAddress(req);
      // data.ipAddress = ipv4Address;

      // sampleData = await EmailTemplate.create(data);
      let sendData = {
        templateId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        templateStatus: 1,
        status: 1,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: companyId,
      };

      sampleData = await EmailTemplate.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      employee_name: data?.employee_name,
      leave_reason: data?.leave_reason || "",
      leave_type: data?.leave_type || "",
      fromDate: data?.fromDate || "",
      toDate: data?.toDate || "",
      approval_name: data?.approval_name || "",
      company_name: req?.user?.companyDetail?.name,
    };

    if (haveToSend) {
      const body = replacePlaceholders(sampleData?.body, replacements);

      sendMail(req?.user?.companyId, data.email, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};
