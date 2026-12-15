const moment = require("moment/moment");
const { RegularizeHolidayLeave, sequelize } = require("../config/database");
const { getWorkingYearDate, getWorkingYear } = require("./common");
const { Op, Sequelize } = require("sequelize");
const { findJoiningDate, calculateEmployeeRegularizeHolidayLeave } = require("../common/salaryCron");

module.exports.calculateLeave = async (leaveData, date, endDate, userId, company, companyWorkingDays, employeeWorkingDays) => {
  const results = [];
  let balanceLeave = 1;
  // let balanceLeave = await this.getBalanceLeave(leaveData, date);
  const resultOfCalculateTotalLeave = await this.calculateTotalLeave(date, endDate, userId, company, companyWorkingDays, employeeWorkingDays);

  balanceLeave = resultOfCalculateTotalLeave?.days;
  const monthlyLeaveData = {
    totalLeave: 0,
    balanceLeave: balanceLeave || 1,
  };

  for (const entry of leaveData) {
    const leaveToDate = entry.toDate ? moment(entry?.toDate).format("DD-MM-YYYY") : null;
    const leaveFromDate = entry.fromDate ? moment(entry?.fromDate).format("DD-MM-YYYY") : null;
    const leaveType = entry?.leaveType?.name;
    const managerName =
      entry?.managerApprovedStatus !== "pending"
        ? entry?.reportToName?.firstName
          ? entry?.reportToName?.firstName
          : "" + " " + entry?.reportToName?.lastName
          ? entry?.reportToName?.lastName
          : ""
        : "";
    const hrName = entry?.hrName?.firstName ? entry?.hrName?.firstName : "" + " " + entry?.hrName?.lastName ? entry?.hrName?.lastName : "";

    const adminName = entry?.adminName?.firstName ? entry?.adminName?.firstName : "" + " " + entry?.adminName?.lastName ? entry?.adminName?.lastName : "";
    const regularizeLeaveApprovedByDetail =
      (entry?.regularizeLeaveApprovedByDetail?.firstName ? entry?.regularizeLeaveApprovedByDetail?.firstName : "") +
      " " +
      (entry?.regularizeLeaveApprovedByDetail?.lastName ? entry?.regularizeLeaveApprovedByDetail?.lastName : "");

    let totalLeaveDays = parseFloat(entry.totalLeaveDays) || 1; // Assuming 1 day if totalLeaveDays is null

    if (entry?.isRegularizedByHoliday) {
      const totalLeaveDaysSum = await RegularizeHolidayLeave.sum("totalLeaveDays", {
        where: {
          userId: entry?.userId,
          companyId: entry?.companyId,
          leaveDate: {
            [Op.gte]: entry?.fromDate, // Greater than or equal to the start of the month
            [Op.lt]: moment(entry?.toDate).add(1, "day").format("YYYY-MM-DD"), // Less than the next day
          },
          status: true,
        },
      });
      totalLeaveDays = parseFloat(entry.totalLeaveDays) - parseFloat(totalLeaveDaysSum);
    } else {
      totalLeaveDays = parseFloat(entry.totalLeaveDays);
    }

    // Update the total and balance leaves for the month
    monthlyLeaveData.totalLeave += totalLeaveDays;
    // monthlyLeaveData.balanceLeave -= totalLeaveDays;

    monthlyLeaveData.totalLeave = monthlyLeaveData.totalLeave - entry?.sandwichLeaveDays;
    // monthlyLeaveData.balanceLeave =
    //   monthlyLeaveData.balanceLeave - entry?.sandwichLeaveDays;

    let data = {
      leaveToDate: leaveToDate,
      leaveFromDate: leaveFromDate,
      leaveType: leaveType,
      regularizeReason: entry.regularizeReason,
      isFirstHalf: entry?.isFirstHalf,
      isSecondHalf: entry?.isSecondHalf,
      totalLeaveDays: totalLeaveDays,
      managerName: managerName,
      hrName: hrName,
      adminName: adminName,
      regularizeLeaveApprovedByDetail: regularizeLeaveApprovedByDetail,
      regularizeStatus: entry?.regularizeStatus,
      isAttendanceLeave: entry?.isAttendanceLeave,
      isDSRLeave: entry?.isDSRLeave,
      isNormalLeave: entry?.isNormalLeave,
    };

    results.push(data);
  }

  if (company?.leavePolicy === "yearly") {
    let yearlyTotalLeave = 0;
    let result = await getWorkingYearDate(moment(date).format("YYYY-MM-DD"), company.workingYear);
    let sDate = result.sDate;
    let eDate = result.eDate;

    const resultYearlyTotalLeave = await this.findYearlyTotalLeave(sDate, eDate, company.companyId, userId);
    monthlyLeaveData["yearlyTotalLeave"] = resultYearlyTotalLeave?.totalYearLeaveSum;
    let regularizedCount = await this.sumEmployeeRegularizeHolidayLeave(sDate, eDate, company?.companyId, userId);
    monthlyLeaveData.yearlyTotalLeave -= regularizedCount;
    monthlyLeaveData.balanceLeave -= monthlyLeaveData.yearlyTotalLeave;
  } else {
    monthlyLeaveData.balanceLeave -= monthlyLeaveData.totalLeave;
  }

  return { leaveDetails: results, monthlyLeaveData: monthlyLeaveData };
};

module.exports.calculateTotalLeave = async (startDate, endDate, userId, company, companyWorkingDays, employeeWorkingDays, lastMonth) => {
  try {
    startDate = moment(startDate).format("YYYY-MM-DD");
    endDate = moment(endDate).format("YYYY-MM-DD");
    const year = moment(startDate).year();
    let companyId = company?.companyId;
    let salaryDate = moment(startDate).format("YYYY-MM-DD");

    if (company?.leavePolicy === "yearly") {
      let result = await getWorkingYearDate(moment(startDate).format("YYYY-MM-DD"), company.workingYear);
      startDate = result.sDate;
      endDate = result.eDate;
    }

    const lastDateofMonth = moment(startDate).endOf("month").format("YYYY-MM-DD");

    // The SQL query string
    let query = `
    SELECT cml.*,
    (SELECT SUM(unpaidLeaveDays) 
     FROM EmployeeSalaries 
     WHERE year = :year AND isPaid = true AND userId = :userId) AS unpaidLeaveDays,

    (SELECT SUM(dayleave - COALESCE(l.sandwichLeaveDays, 0)) AS dayleave 
     FROM (
       SELECT 
       CASE 
         WHEN CAST(fromdate AS DATE) < :startDate AND l.isSecondHalf = true THEN 
           DATEDIFF(:startDate, CAST(todate AS DATE)) - 0.5  
         WHEN CAST(fromdate AS DATE) < :startDate AND l.isSecondHalf = false THEN 
           DATEDIFF(:startDate, CAST(todate AS DATE))  
         WHEN CAST(todate AS DATE) > :endDate AND l.isFirstHalf = true THEN   
           DATEDIFF(:endDate, CAST(fromdate AS DATE)) - 0.5 
         WHEN CAST(todate AS DATE) > :endDate AND l.isFirstHalf = false THEN   
           DATEDIFF(:endDate, CAST(fromdate AS DATE)) 
         ELSE 
           DATEDIFF(CAST(todate AS DATE), CAST(fromdate AS DATE))  
       END + 1 AS dayleave,  
       l.sandwichLeaveDays
       FROM Leaves l 
       WHERE l.companyId = :companyId 
       AND l.userId = :userId 
       AND l.leaveStatus = 'accepted'
       And l.isLateLeaveMinusInSalary = true
       AND (CAST(fromdate AS DATE) <=:lastDateofMonth and CAST(todate AS DATE)<=:lastDateofMonth) 
       AND (CAST(fromdate AS DATE) BETWEEN :startDate AND :endDate
         OR CAST(todate AS DATE) BETWEEN :startDate AND :endDate)
     ) AS l ) AS dayleave
    FROM (SELECT cm.companyId, SUM(lm.days) AS days 
          FROM Companies cm 
          INNER JOIN LeaveTypeMasters lm 
          ON cm.companyId = lm.companyId 
          AND lm.status = true and lm.isLateLeaveMinusInSalary = true
          GROUP BY cm.companyId, cm.leavePolicy
         ) cml
    WHERE cml.companyId = :companyId;
    `;

    // Execute the query using Sequelize
    let result = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
        startDate,
        endDate,
        year,
        lastDateofMonth,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    // Return the result

    const joiningDateRes = await findJoiningDate(companyId, userId);

    const workingYear = await getWorkingYear(salaryDate, company?.workingYear);
    if (workingYear === joiningDateRes?.year) {
      if (company?.leavePolicy === "yearly") {
        if (company?.workingYear === "calender") {
          let months = 12 - joiningDateRes.month;

          const finalDays = (result[0].days * months) / 12;
          result[0].days = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
        }
        if (company?.workingYear === "accounting") {
          let findMonth = joiningDateRes.month;
          if (findMonth >= 4 && findMonth <= 12) {
            findMonth = findMonth - 3;
          } else if (findMonth <= 3) {
            findMonth = findMonth + 9;
          }

          let months = 12 - findMonth;

          const finalDays = (result[0].days * months) / 12;
          result[0].days = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
        }
      }
      const momentDate = moment(salaryDate);
      if (company.leavePolicy === "monthly" && joiningDateRes?.month == momentDate.month() + 1) {
        if (employeeWorkingDays < companyWorkingDays) {
          const remainingWorkingDays = companyWorkingDays - employeeWorkingDays;
          if (remainingWorkingDays > result[0].days) {
            let companyLeaveDay = result[0].days - remainingWorkingDays;
            if (companyLeaveDay < 0) {
              result[0].days = 0;
            } else {
              result[0].days = companyLeaveDay;
            }
          }
        }
      }
    }

    const totalregularizeSum = await calculateEmployeeRegularizeHolidayLeave(moment(lastMonth), companyId, userId);

    if (totalregularizeSum > 0) {
      result[0].dayleave = parseFloat(result[0].dayleave) - totalregularizeSum;
    }

    return result[0];
  } catch (e) {
    console.log("Error in calculate total leave: ", e);
    throw e;
  }
};

module.exports.findYearlyTotalLeave = async (sDate, eDate, companyId, userId) => {
  try {
    const query = ` SELECT 
    SUM(
        DATEDIFF(
            LEAST(l.toDate, :eDate), 
            GREATEST(l.fromDate, :sDate)
        ) + 1 
        - IF(l.fromDate >= :sDate AND l.isSecondHalf = TRUE, 0.5, 0)
        - IF(l.toDate <= :eDate AND l.isFirstHalf = TRUE, 0.5, 0)
        - COALESCE(l.sandwichLeaveDays, 0)
        ) AS totalYearLeaveSum
    FROM Leaves l
    WHERE l.fromDate <= :eDate 
      AND l.toDate >= :sDate
      AND LEAST(l.toDate, :eDate) >= GREATEST(l.fromDate, :sDate)
      AND l.leaveStatus = 'accepted'
      AND l.companyId = :companyId
      AND l.userId = :userId;`;

    // Execute the query using Sequelize
    let result = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
        sDate,
        eDate,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });
    return result[0];
  } catch (error) {
    console.log(" error in find yearly total leave : ", error);
  }
};

module.exports.sumEmployeeRegularizeHolidayLeave = async (fromDate, toDate, companyId, userId) => {
  try {
    fromDate = moment(fromDate).format("YYYY-MM-DD");
    toDate = moment(toDate).format("YYYY-MM-DD");

    const totalLeaveDaysSum = await RegularizeHolidayLeave.sum("totalLeaveDays", {
      where: {
        userId: userId,
        companyId: companyId,
        leaveDate: {
          [Op.gte]: fromDate, // Greater than or equal to the start of the month
          [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than the next day
        },
        status: true,
        isLeaveAccepted: true,
      },
    });

    return totalLeaveDaysSum || 0; // Return 0 if no records are found
  } catch (e) {
    console.log("Error in calculating employee regularized holiday leave: ", e);
    throw e;
  }
};
