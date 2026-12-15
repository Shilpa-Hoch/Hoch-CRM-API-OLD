const { Op, Sequelize } = require("sequelize");
const { Holiday, NonWorkingDay, EmployeeSalary, Leave, Employee } = require("../config/database");
const moment = require("moment-timezone");
// start salary module function
module.exports.getTotalDaysInMonth = async (month) => {
  // Use moment to get the number of days in the specified month
  const totalDays = month.daysInMonth();
  return totalDays;
};
module.exports.getWorkingYear = (date, yearType) => {
  const momentDate = moment(date); // Cache moment object

  // console.log("yearType : ", yearType);
  if (yearType === "calender") {
    return momentDate.year(); // Return calendar year directly
  }

  if (yearType === "accounting") {
    const findMonth = momentDate.month() + 1; // 0 (January) to 11 (December)
    if (findMonth >= 4 && findMonth <= 12) {
      // April to December
      return momentDate.year();
    } else if (findMonth <= 3) {
      // January to March
      return momentDate.year() - 1;
    }
  }
};

module.exports.getWorkingYearDate = (date, yearType) => {
  const momentDate = moment(date);
  let startDate, endDate, year;

  // console.log("yearType", yearType);
  if (yearType === "calender") {
    year = momentDate.year(); // Get the year
    startDate = moment(`${year}-01-01`).format("YYYY-MM-DD");
    endDate = moment(`${year}-12-31`).format("YYYY-MM-DD");
  }

  if (yearType === "accounting") {
    const findMonth = momentDate.month();
    if (findMonth >= 4 && findMonth <= 12) {
      // April to December
      year = momentDate.year();
    } else if (findMonth <= 3) {
      // January to March
      year = momentDate.year() - 1;
    }
    startDate = moment(`${year}-04-01`).format("YYYY-MM-DD");
    endDate = moment(`${year + 1}-03-31`).format("YYYY-MM-DD");
  }

  // console.log(startDate, " ;;;;;;;;;;;;;;;;; ", endDate);
  return {
    sDate: startDate,
    eDate: endDate,
  };
};

module.exports.getTotalNonWorkingDaysInMonth = async (companyId, month) => {
  const fromDate = month.startOf("month").format("YYYY-MM-DD");
  const toDate = month.endOf("month").format("YYYY-MM-DD");

  const nonWorkingDays = await NonWorkingDay.findAll({
    where: {
      status: true,
      companyId: companyId,
      date: {
        [Op.gte]: fromDate, // Greater than or equal to the start of the month
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than the next day
      },
    },
  });
  return nonWorkingDays;
};

module.exports.getTotalHolidaysInMonth = async (companyId, month) => {
  const fromDate = month.startOf("month").format("YYYY-MM-DD");
  const toDate = month.endOf("month").format("YYYY-MM-DD");

  const holidays = await Holiday.findAll({
    where: {
      status: true,
      companyId: companyId,
      date: {
        [Op.gte]: fromDate, // Greater than or equal to the start of the month
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than the next day
      },
    },
  });
  return holidays;
};

module.exports.checkUserSalaryPaidOrNot = async (companyId, userId, date) => {
  const month = moment(date).format("MMM");

  const foundSalary = await EmployeeSalary.findOne({
    where: {
      status: true,
      companyId: companyId,
      month: month,
      userId: userId,
      isPaid: true,
    },
  });

  return foundSalary;
};

// end salary module function
module.exports.getCurrentMonthDates = () => {
  const startDate = moment().startOf("month").format("YYYY-MM-DD");
  const endDate = moment().endOf("month").format("YYYY-MM-DD");

  return {
    startDate, // Already in 'YYYY-MM-DD' format, no need for toISOString()
    endDate, // Already in 'YYYY-MM-DD' format
  };
};

// Helper function to convert hh:mm to total minutes
module.exports.timeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

// Helper function to convert total minutes back to hh:mm
module.exports.minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}:${minutes.toString().padStart(2, "0")}`;
};

// Helper function to check if a given date range is a holiday
module.exports.isHoliday = async (companyId, dateStart, dateEnd) => {
  const holiday = await Holiday.findOne({
    where: {
      companyId: companyId,
      date: { [Op.between]: [dateStart, dateEnd] },
      status: true,
    },
  });
  return !!holiday;
};

// Loop to find the most recent working day (non-holiday)
module.exports.findLastWorkingDay = async (companyId, start, end) => {
  while (await this.isHoliday(companyId, start, end)) {
    start = moment(start).subtract(1, "days").startOf("day").toDate();
    end = moment(end).subtract(1, "days").endOf("day").toDate();
  }
  return { start, end };
};

module.exports.findLastWorkingDayForAdminDashboard = async (companyId, start, end, timezone) => {
  let isNonWorkingDay = true;

  while (isNonWorkingDay) {
    // Check if the current date is a holiday
    const isHoliday = await this.isHoliday(companyId, start, end);

    // Create the start and end of the day for `start` to use in the query
    const startOfDay = moment(start).tz(timezone).startOf("day").toDate();
    const endOfDay = moment(start).tz(timezone).endOf("day").toDate();

    // Check if the current date is a non-working day in the database
    const nonWorkingDay = await NonWorkingDay.findOne({
      where: {
        companyId: companyId,
        date: {
          [Op.between]: [startOfDay, endOfDay],
        },
        status: true,
      },
    });

    // If the day is neither a holiday nor a non-working day, stop the loop
    if (!isHoliday && !nonWorkingDay) {
      isNonWorkingDay = false;
    } else {
      // Move back one day
      start = moment(start).tz(timezone).subtract(1, "days").startOf("day").toDate();
      end = moment(end).tz(timezone).subtract(1, "days").endOf("day").toDate();
    }
  }

  return { start, end };
};

module.exports.findYesterDayLeave = async (companyId, userId, yesterDayDate) => {
  const yesterdayLeave = await Leave.findOne({
    where: {
      status: true,
      companyId: companyId,
      userId: userId,
      leaveStatus: "accepted",
      isNormalLeave: true,
      [Op.and]: [
        {
          [Op.or]: [Sequelize.where(Sequelize.fn("DATE", Sequelize.col("fromDate")), yesterDayDate), Sequelize.where(Sequelize.fn("DATE", Sequelize.col("toDate")), yesterDayDate)],
        },
        {
          [Op.or]: [{ isFirstHalf: true }, { isSecondHalf: true }],
        },
      ],
    },
    // logging: true,
  });
  return yesterdayLeave;
};

module.exports.checkLeaveAddedByAttendaceOrDSR = async (companyId, userId, yesterDayDate, checkDSRLeave) => {
  let query = {
    status: true,
    companyId: companyId,
    userId: userId,
    leaveStatus: "accepted",
  };

  if (checkDSRLeave) {
    query[Op.and] = [
      {
        [Op.or]: [Sequelize.where(Sequelize.fn("DATE", Sequelize.col("fromDate")), yesterDayDate), Sequelize.where(Sequelize.fn("DATE", Sequelize.col("toDate")), yesterDayDate)],
      },
      {
        [Op.or]: [{ isAttendanceLeave: true }, { isDSRLeave: true }],
      },
    ];
  } else {
    query["isAttendanceLeave"] = true;
    query[Op.or] = [Sequelize.where(Sequelize.fn("DATE", Sequelize.col("fromDate")), yesterDayDate), Sequelize.where(Sequelize.fn("DATE", Sequelize.col("toDate")), yesterDayDate)];
  }

  const yesterdayLeave = await Leave.findOne({
    where: query,
  });

  return yesterdayLeave;
};

module.exports.totalMonthEmployeeWorked = async (companyId, userId, startDate, endDate) => {
  try {
    // Find the employee record
    const findEmployee = await Employee.findOne({
      where: { userId: userId, companyId: companyId },
    });

    if (!findEmployee) {
      throw new Error("Employee not found");
    }

    // Get the joining date and adjust the start date if needed
    const joiningDate = moment(findEmployee.joiningDate);
    const effectiveStartDate = moment(startDate).isBefore(joiningDate) ? joiningDate : moment(startDate);

    // Calculate the total months between the effective start date and end date
    const totalMonthsWorked = moment(endDate).diff(effectiveStartDate, "months", true); // true for partial months

    console.log("totalMonthsWorked :", totalMonthsWorked);
    return Math.floor(totalMonthsWorked) + 1; // Round down if you want only full months
  } catch (error) {
    console.error(error);
    throw new Error("Error calculating total months worked");
  }
};
