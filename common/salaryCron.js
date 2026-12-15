const {
  EmployeeSalaryPackage,
  Company,
  EmployeeSalary,
  EmployeeSalaryCreditAllowance,
  EmployeeSalaryDebitAllowance,
  EmployeeSalaryDetail,
  sequelize,
  AdditionalAllowance,
  AdditionalAllowanceDetail,
  RegularizeHolidayLeave,
  CronSetting,
} = require("../config/database");
const moment = require("moment/moment");

const { Op, Sequelize } = require("sequelize");
const { getTotalNonWorkingDaysInMonth, getTotalHolidaysInMonth, getTotalDaysInMonth, getWorkingYear, getWorkingYearDate } = require("./common");
const { addCronErrorHandling } = require("./errorHandling");
const { addCronHistory } = require("./addCronHistory");

module.exports.generateSalary = async (companyId, cronName) => {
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
            name: "Generate salary",
            activeStatus: true,
          },
        },
      ],
    });
    for (const company of companies) {
      const isCronRun = company.cronSettings.find((val) => val.name === "Generate salary" && val.activeStatus === true);
      if (isCronRun) {
        // console.log("companyId : ", company?.companyId);

        const usersSalaryPackage = await EmployeeSalaryPackage.findAll({
          where: { companyId: company?.companyId, status: true },
          include: [
            {
              model: EmployeeSalaryCreditAllowance,
              as: "employeeSalaryCreditAllowanceDetails",
              attributes: ["name", "creditAmount", "percentage", "employeeSalaryCreditAllowanceId"],
              where: {
                status: true,
              },
            },
            {
              model: EmployeeSalaryDebitAllowance,
              as: "employeeSalaryDebitAllowanceDetails",
              attributes: ["name", "debitAmount", "percentage", "employeeSalaryDebitAllowanceId"],
              where: {
                status: true,
              },
            },
          ],
        });

        const createdSalary = await this.createSalary(usersSalaryPackage, company, false);
      }
    }
    console.log("================ Salary generated successfully ==================", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (err) {
    console.log("Error in calculate bill generate Cron : ", err);
    let newErr = addCronErrorHandling(companyId, "Generate salary", err);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

module.exports.createSalary = async (usersSalaryPackage, company, isRegenerated, selectedMonth) => {
  try {
    // Get the last month

    let lastMonth = moment().subtract(1, "month");
    // console.log("lastMonth : ", lastMonth);
    if (selectedMonth) {
      lastMonth = moment(selectedMonth);
    }

    const companyStartDate = lastMonth.startOf("month").format("YYYY-MM-DD");
    const year = moment(lastMonth).year();

    const totalMonthDays = await getTotalDaysInMonth(lastMonth);
    const totalNonWorkingDays = await getTotalNonWorkingDaysInMonth(company?.companyId, lastMonth);
    const totalHolidays = await getTotalHolidaysInMonth(company?.companyId, lastMonth);

    // console.log("totalHolidays: ", totalHolidays.length);

    let workingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;
    // console.log("totalNonWorkingDays: ", totalNonWorkingDays);

    let companyWorkingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;
    // console.log("companyWorkingDays: ", companyWorkingDays);
    for (const salaryPackageDetail of usersSalaryPackage) {
      let { startDate, salaryAmount } = salaryPackageDetail;

      const endOfMonth = lastMonth.clone().endOf("month");
      // If startDate is provided, calculate the working days from the start date to the end of last month
      if (startDate) {
        let start = moment(startDate);

        // Ensure startDate is within the last month
        if (start.isBefore(lastMonth.startOf("month"))) {
          startDate = lastMonth.startOf("month");
          start = moment(startDate);
        }

        const daysFromStartDate = endOfMonth.diff(start, "days") + 1;

        // Filter non-working days and holidays that fall between startDate and endOfMonth
        const filteredNonWorkingDays = totalNonWorkingDays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));

        const filteredHolidays = totalHolidays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));

        // console.log("startDate : ", startDate);

        // console.log("daysFromStartDate : ", daysFromStartDate);
        // console.log("filteredNonWorkingDays : ", filteredNonWorkingDays.length);
        // console.log("filteredHolidays : ", filteredHolidays.length);

        workingDays = daysFromStartDate - filteredNonWorkingDays.length - filteredHolidays.length;

        if (workingDays > companyWorkingDays) {
          workingDays = companyWorkingDays;
        }

        // console.log(
        //   `Working days for ${startDate} to end of last month: `,
        //   workingDays
        // );
      }
      // console.log(
      //   "salaryPackageDetail?.payAmount : ",
      //   salaryPackageDetail?.payAmount
      // );

      let leaveStartDate = moment(startDate).format("YYYY-MM-DD");
      let leaveEndDate = moment(endOfMonth).format("YYYY-MM-DD");

      let salaryDate = moment(startDate).format("YYYY-MM-DD") || lastMonth.startOf("month").format("YYYY-MM-DD");

      if (company?.leavePolicy === "yearly") {
        let result = await getWorkingYearDate(moment(startDate).format("YYYY-MM-DD"), company.workingYear);
        leaveStartDate = result.sDate;
        leaveEndDate = result.eDate;
      }

      const leaveCut = await this.calculateEmployeeLeave(
        leaveStartDate, // calender year,
        leaveEndDate, // calender year,
        salaryPackageDetail?.companyId,
        salaryPackageDetail?.userId,
        year,
        company,
        salaryDate,
        companyWorkingDays,
        workingDays,
        lastMonth
      );

      const paidLeaveCal = await this.calculateEmployeePaidLeave(leaveCut, company);
      let payAmount = (workingDays * salaryPackageDetail?.payAmount) / companyWorkingDays;

      // Create salary data for last month
      let createData = {
        workingDays: workingDays,
        userId: salaryPackageDetail?.userId,
        employeeSalaryPackageId: salaryPackageDetail?.employeeSalaryPackageId,
        companyId: salaryPackageDetail?.companyId,
        salaryAmount: salaryPackageDetail?.salaryAmount,
        debitAmountTotal: salaryPackageDetail?.debitAmountTotal,
        payAmount: payAmount.toFixed(2),
        leavePolicy: company.leavePolicy,
        salaryDate: salaryDate,
        year: lastMonth.year(),
        month: lastMonth.format("MMM"), // Short month format
        unpaidLeaveDays: paidLeaveCal.unpaidLeaveDays,
      };

      // console.log("createData : ", createData);
      if (isRegenerated?.toString() === "true") {
        createData["isRegenerated"] = true;
        createData["regeneratedDate"] = moment().format("YYYY-MM-DD");
      }
      let unPaidLeaveAmount = 0;
      // debit unpaid leave salary
      if (paidLeaveCal?.unpaidLeaveDays > 0) {
        unPaidLeaveAmount = await this.calculateEmployeeUnPaidLeaveSalary(salaryPackageDetail?.salaryAmount, paidLeaveCal?.unpaidLeaveDays, companyWorkingDays);
        payAmount = payAmount - unPaidLeaveAmount;
        createData.payAmount = payAmount.toFixed(2);
        const debitAmountTotal = parseFloat(createData.debitAmountTotal) + unPaidLeaveAmount;
        // console.log("debitAmountTotal : ", createData.debitAmountTotal);
        createData.debitAmountTotal = debitAmountTotal?.toFixed(2);
      }

      const newSalary = await EmployeeSalary.create(createData);

      // Handling credit allowance details (if any)
      if (salaryPackageDetail?.employeeSalaryCreditAllowanceDetails?.length) {
        let salaryCreditDetails = salaryPackageDetail?.employeeSalaryCreditAllowanceDetails?.map((cr) => ({
          employeeSalaryId: newSalary.employeeSalaryId,
          employeeSalaryCreditAllowanceId: cr.employeeSalaryCreditAllowanceId,
          companyId: salaryPackageDetail?.companyId,
          amount: cr?.dataValues?.creditAmount,
          name: cr?.dataValues?.name,
          percentage: cr?.dataValues?.percentage,
          userId: salaryPackageDetail?.userId,
          allowanceType: "credit",
        }));
        await EmployeeSalaryDetail.bulkCreate(salaryCreditDetails);
      }

      // Handling debit allowance details (if any)
      if (salaryPackageDetail?.employeeSalaryDebitAllowanceDetails?.length) {
        let salaryDebitDetails = salaryPackageDetail?.employeeSalaryDebitAllowanceDetails?.map((dr) => ({
          employeeSalaryId: newSalary.employeeSalaryId,
          employeeSalaryDebitAllowanceId: dr.employeeSalaryDebitAllowanceId,
          companyId: salaryPackageDetail?.companyId,
          amount: dr?.dataValues?.debitAmount,
          name: dr?.dataValues?.name,
          percentage: dr?.dataValues?.percentage,
          userId: salaryPackageDetail?.userId,
          allowanceType: "debit",
        }));
        await EmployeeSalaryDetail.bulkCreate(salaryDebitDetails);
      }
      // Handling additional allowance details

      await this.findAdditionalAllowanceAndAdd(salaryPackageDetail?.userId, salaryPackageDetail?.companyId, newSalary.employeeSalaryId);
      // add entry for un paid leave in debit for salary slip
      if (unPaidLeaveAmount > 0 && paidLeaveCal?.unpaidLeaveDays > 0) {
        await this.debitLeaveDaySalary(salaryPackageDetail?.userId, salaryPackageDetail?.companyId, newSalary.employeeSalaryId, unPaidLeaveAmount, paidLeaveCal?.unpaidLeaveDays);
      }
    }
  } catch (e) {
    console.log("Error in create salary: ", e);
  }
};
module.exports.calculateEmployeeLeave = async (startDate, endDate, companyId, userId, year, company, salaryDate, companyWorkingDays, employeeWorkingDays, lastMonth) => {
  try {
    // For testing purposes, you are setting static values.
    // Make sure to pass dynamic values when calling this function.
    const lastDateofLastMonth = lastMonth.endOf("month").format("YYYY-MM-DD");
    // console.log(
    //   "first : ",
    //   startDate,
    //   endDate,
    //   companyId,
    //   userId,
    //   year,
    //   lastDateofLastMonth
    // );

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
         WHEN (l.isFirstHalf = true or l.isSecondHalf = true) THEN
           DATEDIFF( CAST(fromdate AS DATE), CAST(toDate AS DATE)) - 0.5 
         ELSE 
           DATEDIFF(CAST(todate AS DATE), CAST(fromdate AS DATE))  
       END + 1 AS dayleave,  
       l.sandwichLeaveDays
       FROM Leaves l 
       WHERE l.companyId = :companyId 
       AND l.userId = :userId 
       AND l.leaveStatus = 'accepted'
       And l.isLateLeaveMinusInSalary = true
       AND (CAST(fromdate AS DATE) <=:lastDateofLastMonth and CAST(todate AS DATE)<=:lastDateofLastMonth) 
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
        lastDateofLastMonth,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
      // logging: true,
    });

    // Return the result
    // console.log("result before : ", result[0]);

    const joiningDateRes = await this.findJoiningDate(companyId, userId);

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
          // console.log("months : ", months);

          const finalDays = (result[0].days * months) / 12;
          result[0].days = Math.abs(finalDays - Math.floor(finalDays) - 0.5) < 0.25 ? Math.floor(finalDays) + 0.5 : Math.round(finalDays);
          // console.log("result accounting ========== : ", result[0].days);
        }
      }
      const momentDate = moment(salaryDate);
      if (company.leavePolicy === "monthly" && joiningDateRes.month == momentDate.month() + 1) {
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

    const totalregularizeSum = await this.calculateEmployeeRegularizeHolidayLeave(lastMonth, companyId, userId);
    // console.log("-------------- before -----------------", result[0].dayleave);

    // console.log(
    //   "=============== totalregularizeSum ============= : ",
    //   totalregularizeSum
    // );

    if (totalregularizeSum > 0) {
      result[0].dayleave = parseFloat(result[0].dayleave) - totalregularizeSum;
    }
    // console.log("-------------- after -----------------", result[0].dayleave);

    // console.log("result after: ", result[0]);

    return result[0];
  } catch (e) {
    console.log("Error in calculate employee leave: ", e);
    throw e;
  }
};

module.exports.calculateEmployeeRegularizeHolidayLeave = async (month, companyId, userId) => {
  try {
    const fromDate = month.startOf("month").format("YYYY-MM-DD");
    const toDate = month.endOf("month").format("YYYY-MM-DD");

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

module.exports.calculateEmployeePaidLeave = async (data, company) => {
  try {
    let companyAllowLeave = data.days;

    let unpaidLeaveDays = 0;
    let totalLeaveTaken = data?.dayleave || 0;

    if (totalLeaveTaken > 0) {
      if (company.leavePolicy === "yearly") {
        let remainingLeave;

        // console.log("companyAllowLeave : ", companyAllowLeave);
        // console.log("totalLeaveTaken : ", totalLeaveTaken);
        // console.log("data.unPaidDays : ", data.unpaidLeaveDays);

        remainingLeave = companyAllowLeave - totalLeaveTaken + data.unpaidLeaveDays;
        // console.log("remainingLeave : ", remainingLeave);
        if (remainingLeave < 0) {
          unpaidLeaveDays = remainingLeave * -1;
        }
      }
      if (company.leavePolicy === "monthly") {
        const remainingLeave = companyAllowLeave - totalLeaveTaken;
        if (remainingLeave < 0) {
          unpaidLeaveDays = totalLeaveTaken - companyAllowLeave;
        }
      }
    }

    // console.log(" =================== json ================", {
    //   unpaidLeaveDays: unpaidLeaveDays,
    // });
    return {
      unpaidLeaveDays: unpaidLeaveDays,
    };
  } catch (e) {
    console.log("Error in calculate employee leave: ", e);
    throw e;
  }
};

module.exports.findJoiningDate = async (companyId, userId) => {
  try {
    // The SQL query string
    let query = `select cm.workingYear,cm.leavePolicy , year(e.joiningDate) year,MONTH(e.joiningDate)  month
from Employees e,Companies cm where e.userId=:userId and cm.companyId=:companyId `;

    // Execute the query using Sequelize
    let result = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    // Return the result

    // console.log("result of joining date: ", result[0]);

    return result[0];
  } catch (e) {
    console.log("Error in calculate employee leave: ", e);
    throw e;
  }
};
module.exports.calculateEmployeeUnPaidLeaveSalary = async (salaryAmount, unPaidDays, companyWorkingDays) => {
  try {
    // console.log(
    //   "mflkdsmflksdnfs d----------------------",
    //   salaryAmount,
    //   unPaidDays,
    //   companyWorkingDays
    // );
    let unPaidLeaveAmount = (unPaidDays * salaryAmount) / companyWorkingDays;
    // console.log("unPaidLeaveAmount : ", unPaidLeaveAmount);
    return unPaidLeaveAmount;
  } catch (e) {
    console.log("Error in calculate employee leave: ", e);
    throw e;
  }
};

module.exports.findAdditionalAllowanceAndAdd = async (userId, companyId, employeeSalaryId) => {
  try {
    const additionalAllowances = await AdditionalAllowance.findAll({
      where: {
        paymentStatus: "pending",
        allowanceStatus: "accept",
        userId: userId,
        companyId: companyId,
        status: true,
      },
      include: [
        {
          model: AdditionalAllowanceDetail,
          as: "additionalAllowanceDetails",
          attributes: ["amount", "name", "additionalAllowanceDetailId", "additionalAllowanceId"],
          where: {
            status: true,
          },
        },
      ],
    });
    const employeeSalary = await EmployeeSalary.findByPk(employeeSalaryId);

    let finaAdditionalAllowances = [];
    if (additionalAllowances?.length) {
      for (const data of additionalAllowances) {
        if (data?.dataValues?.additionalAllowanceDetails?.length) {
          data?.dataValues?.additionalAllowanceDetails?.map((val) => {
            const detailObj = {
              name: val?.name,
              amount: val?.amount,
              employeeSalaryId: employeeSalaryId,
              companyId: companyId,
              allowanceType: "credit",
              userId: userId,
              additionalAllowanceId: val?.additionalAllowanceId,
            };
            finaAdditionalAllowances.push(detailObj);
          });
        }
      }
      // console.log("finaAdditionalAllowances : ", finaAdditionalAllowances);

      const totalAmount = finaAdditionalAllowances.reduce((sum, allowance) => {
        // Convert amount to a number and add to sum
        return sum + parseFloat(allowance.amount);
      }, 0);

      // console.log(`Total amount: ${totalAmount}`);

      employeeSalary.payAmount = (parseFloat(employeeSalary.payAmount) + totalAmount).toFixed(2);

      employeeSalary.salaryAmount = parseFloat(employeeSalary.salaryAmount) + totalAmount;

      await employeeSalary.save();
      await EmployeeSalaryDetail.bulkCreate(finaAdditionalAllowances);
    }
  } catch (e) {
    console.log("Error in find and create additional allowance in salary: ", e);
  }
};

module.exports.debitLeaveDaySalary = async (userId, companyId, employeeSalaryId, debitAmount, leaveDays) => {
  try {
    const detailObj = {
      name: "Total unpaid leave : " + leaveDays,
      amount: debitAmount.toFixed(2),
      employeeSalaryId: employeeSalaryId,
      companyId: companyId,
      allowanceType: "debit",
      userId: userId,
    };

    await EmployeeSalaryDetail.create(detailObj);
  } catch (e) {
    console.log("Error in create debit Leave Day Salary: ", e);
  }
};
