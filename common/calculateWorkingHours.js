const moment = require("moment");

module.exports.calculateWorkingHours = (attendanceData) => {
  const results = [];

  const groupedByDate = {};

  attendanceData.forEach((entry) => {
    const date = entry.loginTime
      ? new Date(entry.loginTime).toISOString().split("T")[0]
      : null;

    if (date) {
      if (!groupedByDate[date]) {
        groupedByDate[date] = {
          date,
          totalLunchBreakHours: 0,
          totalWorkingHours: 0,
          punchIn: [],
          punchOut: [],
          lunchIn: [],
          lunchOut: [],
        };
      }

      const loginTime = entry.loginTime ? new Date(entry.loginTime) : null;
      const logoutTime = entry.logoutTime ? new Date(entry.logoutTime) : null;
      const lunchInTime = entry.lunchInTime
        ? new Date(entry.lunchInTime)
        : null;
      const lunchOutTime = entry.lunchOutTime
        ? new Date(entry.lunchOutTime)
        : null;

      if (loginTime && logoutTime) {
        const workingHours = (logoutTime - loginTime) / (1000 * 60 * 60); // Convert milliseconds to hours
        groupedByDate[date].totalWorkingHours += workingHours;
        groupedByDate[date].punchIn.push(loginTime.toISOString());
        groupedByDate[date].punchOut.push(logoutTime.toISOString());
      }

      if (lunchInTime && lunchOutTime) {
        const lunchBreakHours = (lunchOutTime - lunchInTime) / (1000 * 60 * 60); // Convert milliseconds to hours
        groupedByDate[date].totalLunchBreakHours += lunchBreakHours;
        groupedByDate[date].totalWorkingHours -= lunchBreakHours; // Subtract lunch break from working hours
        groupedByDate[date].lunchIn.push(lunchInTime.toISOString());
        groupedByDate[date].lunchOut.push(lunchOutTime.toISOString());
      }
    }
  });

  for (const key in groupedByDate) {
    groupedByDate[key].totalLunchBreakHours = formatHours(
      groupedByDate[key].totalLunchBreakHours
    );
    groupedByDate[key].totalWorkingHours = formatHours(
      groupedByDate[key].totalWorkingHours
    );
    results.push(groupedByDate[key]);
  }

  return results;
};

function formatHours(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

module.exports.calculateAttendance = (attendanceData, timezone) => {
  const results = [];

  const groupedByDate = {};

  attendanceData.forEach((entry) => {
    const times = [
      entry.loginTime ? moment(entry.loginTime).tz(timezone) : null,
      entry.logoutTime ? moment(entry.logoutTime).tz(timezone) : null,
      entry.lunchInTime ? moment(entry.lunchInTime).tz(timezone) : null,
      entry.lunchOutTime ? moment(entry.lunchOutTime).tz(timezone) : null,
    ].filter((time) => time !== null);

    const date = times.length ? times[0].format("DD-MM-YYYY") : null;

    if (date) {
      if (!groupedByDate[date]) {
        groupedByDate[date] = {
          date,
          totalLunchBreakHours: 0,
          totalWorkingHours: 0,
          punchInTimes: [],
          punchOutTimes: [],
          lunchInTimes: [],
          lunchOutTimes: [],
        };
      }

      const loginTime = entry.loginTime
        ? moment(entry.loginTime).tz(timezone)
        : null;
      const logoutTime = entry.logoutTime
        ? moment(entry.logoutTime).tz(timezone)
        : null;
      const lunchInTime = entry.lunchInTime
        ? moment(entry.lunchInTime).tz(timezone)
        : null;
      const lunchOutTime = entry.lunchOutTime
        ? moment(entry.lunchOutTime).tz(timezone)
        : null;

      if (loginTime) {
        groupedByDate[date].punchInTimes.push(loginTime.format("hh:mm A"));
      }
      if (logoutTime) {
        groupedByDate[date].punchOutTimes.push(logoutTime.format("hh:mm A"));
      }

      if (loginTime && logoutTime) {
        const workingHours = logoutTime.diff(loginTime, "hours", true); // Get difference in hours
        groupedByDate[date].totalWorkingHours += workingHours;
      }

      if (lunchInTime && lunchOutTime) {
        const lunchBreakHours = lunchOutTime.diff(lunchInTime, "hours", true); // Get difference in hours
        groupedByDate[date].totalLunchBreakHours += lunchBreakHours;
        groupedByDate[date].totalWorkingHours -= lunchBreakHours; // Subtract lunch break from working hours
        groupedByDate[date].lunchInTimes.push(lunchInTime.format("hh:mm A"));
        groupedByDate[date].lunchOutTimes.push(lunchOutTime.format("hh:mm A"));
      } else if (lunchInTime && !lunchOutTime) {
        groupedByDate[date].lunchInTimes.push(lunchInTime.format("hh:mm A"));
      } else if (!lunchInTime && lunchOutTime) {
        groupedByDate[date].lunchOutTimes.push(lunchOutTime.format("hh:mm A"));
      }
    }
  });

  for (const key in groupedByDate) {
    groupedByDate[key].totalLunchBreakHours = formatRecordHours(
      groupedByDate[key].totalLunchBreakHours
    );
    groupedByDate[key].totalWorkingHours = formatHoursWithHoursAndMinutes(
      groupedByDate[key].totalWorkingHours
    );
    results.push(groupedByDate[key]);
  }

  return results;
};

const formatRecordHours = (hours) => {
  return Math.max(0, hours).toFixed(2); // Ensure non-negative value and format to 2 decimal places
};

const formatHoursWithHoursAndMinutes = (hours) => {
  const totalMinutes = Math.max(0, hours) * 60; // Ensure non-negative value and convert to minutes
  let h = Math.floor(totalMinutes / 60);
  let m = Math.round(totalMinutes % 60);

  // If minutes are 60, add 1 to hours and set minutes to 0
  if (m === 60) {
    h += 1;
    m = 0;
  }

  return `${h.toString().padStart(2, "0")} Hours ${m
    .toString()
    .padStart(2, "0")} Min`;
};
