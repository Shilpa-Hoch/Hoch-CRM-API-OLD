const moment = require("moment/moment");

module.exports.calculateEmployeeDSR = (dsrData, timezone) => {
  const groupedByDate = {};

  dsrData.forEach((entry) => {
    const date = entry.date ? moment(entry.date).format("DD-MM-YYYY") : null;
    if (!date) return;

    if (!groupedByDate[date]) {
      groupedByDate[date] = {
        date: date,
        data: [],
        dailyDSRMinutes: 0, // Store total minutes instead of hours
      };
    }

    // Calculate time summary in minutes
    const [hours, minutes] = entry.timeSummary.split(":").map(Number);
    const totalMinutes = hours * 60 + minutes;

    // Accumulate minutes
    groupedByDate[date].dailyDSRMinutes += totalMinutes;

    // Prepare data entry
    const data = {
      date: date,
      employeeDSRId: entry.employeeDSRId,
      userId: entry.userId,
      userDetail: entry?.userDetail,
      company: entry?.company,
      projectDetail: entry?.projectDetail,
      companyId: entry.companyId,
      projectId: entry.projectId,
      taskName: entry.taskName,
      taskDescription: entry.taskDescription,
      startTime: moment(entry.startTime).tz(timezone).format("HH:mm A"),
      endTime: moment(entry.endTime).tz(timezone).format("HH:mm A"),
      timeSummary: entry.timeSummary,
      status: entry.status,
      createdBy: entry.createdBy,
      updatedBy: entry.updatedBy,
      createdAt: moment(entry.createdAt).format("DD-MM-YYYY HH:mm A"),
      updatedAt: moment(entry.updatedAt).format("DD-MM-YYYY HH:mm A"),
    };

    groupedByDate[date].data.push(data);
  });

  // Convert groupedByDate object to array format
  const results = Object.values(groupedByDate).map((group) => {
    // Convert total minutes back to "HH:MM" format
    const totalMinutes = group.dailyDSRMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const formattedHours = `${String(hours).padStart(2, "0")}:${String(
      minutes
    ).padStart(2, "0")}`;

    return {
      ...group,
      dailyDSRHours: formattedHours,
    };
  });

  return { dsrDetails: results };
};
