const { addErrorHandling } = require("../../common/errorHandling");
const moment = require("moment-timezone");
const { Project, TaskDetail, Task, User, Attendance, Leave, LeaveTypeMaster, TeamMember, Team, EmployeeDSR, Holiday, Event, MeetingUser } = require("../../config/database");
const { Op, Sequelize } = require("sequelize");
const { calculateCompletedTasksPercentage } = require("../../common/calculateProgressPercentage");
const { minutesToTime, timeToMinutes, getCurrentMonthDates, findLastWorkingDayForAdminDashboard } = require("../../common/common");

module.exports.dashboardCounts = async (req, res) => {
  try {
    const authUser = req?.user;

    let taskInclude = {
      model: TaskDetail,
      as: "taskDetails",
      attributes: ["userId"],
      where: { userId: authUser?.userId, companyId: req?.user?.companyId },
    };

    const completedProjects = await Project.count({
      distinct: true,
      where: {
        status: true,
        projectStatus: "completed",
        companyId: req?.user?.companyId,
      },
      include: taskInclude,
    });
    const inProgressProjects = await Project.count({
      distinct: true,
      where: { status: true, projectStatus: "inProgress" },
      include: taskInclude,
    });
    const pendingProjects = await Project.count({
      distinct: true,
      where: { status: true, projectStatus: "pending" },
      include: taskInclude,
    });

    const holdTasks = await Task.count({
      distinct: true,
      where: {
        status: true,
        taskStatus: "onHold",
        companyId: req?.user?.companyId,
      },
      include: taskInclude,
    });

    const pendingTasks = await Task.count({
      distinct: true,
      where: {
        status: true,
        taskStatus: "pending",
        companyId: req?.user?.companyId,
      },
      include: taskInclude,
    });

    const inProgressTasks = await Task.count({
      distinct: true,
      where: {
        status: true,
        taskStatus: "inProgress",
        companyId: req?.user?.companyId,
      },
      include: taskInclude,
    });

    const totalTeamCount = await TeamMember.count({
      distinct: true,
      where: {
        status: true,
        companyId: req?.user?.companyId,
        userId: req?.user?.userId,
      },
      include: [
        {
          model: Team,
          as: "teamDetail",
          attributes: ["teamId"],
          where: { companyId: req?.user?.companyId, isActive: true },
        },
      ],
    });

    const dashboardCount = {
      pendingProjects: pendingProjects,
      completedProjects: completedProjects,
      inProgressProjects: inProgressProjects,
      totalTeam: totalTeamCount,
      holdTasks: holdTasks,
      inProgressTasks: inProgressTasks,
      pendingTasks: pendingTasks,
    };

    // console.log("userId : ", req?.user?.userId);
    // console.log("dashboardCount : ", dashboardCount);
    return res.status(200).send({
      status: 200,
      data: dashboardCount,
    });
  } catch (error) {
    console.error("Error in dashboard count:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.projectProgress = async (req, res) => {
  try {
    const authUser = req?.user;

    const date = new Date();
    const tasks = await TaskDetail.findAll({
      distinct: true,
      where: {
        createdAt: {
          [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
          [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
        },
        companyId: req?.user?.companyId,
        userId: authUser.userId,
      },
      include: [
        {
          model: Task,
          as: "mainTask",
          include: [
            {
              model: Project,
              as: "projectDetail",
              attributes: ["name", "projectId", "startDate", "endDate", "projectStatus"],
              required: true,
            },
          ],
          attributes: ["name", "startDate", "endDate", "projectId", "taskStatus"],
          required: true,
        },
      ],
    });

    let result = [];
    for (const task of tasks) {
      // console.log(task?.mainTask?.dataValues);
      let progress = 0;
      if (task?.mainTask?.projectId) {
        const allTasks = await Task.findAll({
          where: { projectId: task?.mainTask?.projectId },
          attributes: ["taskStatus"],
        });

        progress = await calculateCompletedTasksPercentage(allTasks);
      }

      // Check if the projectId already exists in the result array
      if (!result.some((item) => item.projectId === task?.mainTask?.projectDetail?.projectId)) {
        result.push({
          projectId: task?.mainTask?.projectDetail?.projectId,
          projectName: task?.mainTask?.projectDetail?.name,
          progress: progress,
        });
      }
    }
    return res.status(200).send({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.error("Error in employee dashboard get project progress :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.taskProgress = async (req, res) => {
  try {
    const authUser = req?.user;
    const timezone = req?.user?.companyDetail?.timeZone || "Asia/Kolkata"; // default timezone

    const todayStart = moment().tz(timezone).startOf("day").toDate();
    const todayEnd = moment().tz(timezone).endOf("day").toDate();

    // Define all possible task statuses
    const allStatuses = ["pending", "inProgress", "completed", "onHold"];

    const tasks = await TaskDetail.findAll({
      attributes: [
        [Sequelize.col("mainTask.taskStatus"), "taskStatus"],
        [Sequelize.fn("COUNT", Sequelize.col("mainTask.taskStatus")), "taskCount"],
      ],
      where: {
        createdAt: {
          [Op.gte]: todayStart, // Start of today
          [Op.lt]: todayEnd, // End of today
        },
        companyId: req?.user?.companyId,
        userId: authUser.userId,
      },
      include: [
        {
          model: Task,
          as: "mainTask",
          attributes: [], // We don't need other attributes for the counting process
          required: true,
        },
      ],
      group: ["mainTask.taskStatus"], // Group by taskStatus to get the count for each status
    });

    // Convert Sequelize response to plain objects
    const taskCounts = tasks.map((task) => ({
      taskStatus: task.get("taskStatus"),
      taskCount: parseInt(task.get("taskCount"), 10),
    }));

    // Fill missing statuses with count 0
    const result = allStatuses.map((status) => {
      const found = taskCounts.find((task) => task.taskStatus === status);
      return {
        taskStatus: status,
        taskCount: found ? found.taskCount : 0,
      };
    });

    return res.status(200).send({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.error("Error in employee dashboard get task progress:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.yesterDayAttendaceDetails = async (req, res) => {
  try {
    const authUser = req?.user;
    const sort = req?.query?.sortedColumn || "attendanceId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const timezone = authUser?.companyDetail?.timeZone;
    const tenDaysAgoStart = moment().tz(timezone).subtract(10, "days").startOf("day").toDate();
    const todayEnd = moment().tz(timezone).endOf("day").toDate();

    // Construct the query based on whether the user is an admin
    let query = {
      status: true,
      createdAt: {
        [Op.gte]: tenDaysAgoStart, // Start of 5 days ago
        [Op.lt]: todayEnd, // End of today
      },
      companyId: req?.user?.companyId,
    };

    if (!authUser?.isAdmin) {
      // If the user is not an admin, filter by their userId
      query.userId = authUser?.userId;
    }

    const attendances = await Attendance.findAll({
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
          required: true,
        },
      ],
      order: [order],
    });

    // Group data by userId and date
    const groupedData = attendances.reduce((acc, attendance) => {
      const userId = attendance.userId;
      const date = moment(attendance.createdAt).tz(timezone).format("YYYY-MM-DD");

      if (!acc[userId]) {
        acc[userId] = {
          user: {
            userId: attendance.userDetail.userId,
            firstName: attendance.userDetail.firstName,
            lastName: attendance.userDetail.lastName,
          },
          attendanceDetails: {},
        };
      }

      if (!acc[userId].attendanceDetails[date]) {
        acc[userId].attendanceDetails[date] = {
          date: date,
          punchIn: [],
          punchOut: [],
          lunchIn: [],
          lunchOut: [],
          totalWorkingHours: 0,
          totalLunchBreakHours: 0,
        };
      }

      // Calculate working hours
      const loginTime = moment(attendance.loginTime).tz(timezone);
      const logoutTime = moment(attendance.logoutTime).tz(timezone);
      const workingHours = attendance.logoutTime ? logoutTime.diff(loginTime, "hours", true) : 0;

      // Calculate lunch break hours
      const lunchInTime = moment(attendance.lunchInTime).tz(timezone);
      const lunchOutTime = moment(attendance.lunchOutTime).tz(timezone);
      const lunchBreakHours = attendance.lunchInTime && attendance.lunchOutTime ? lunchOutTime.diff(lunchInTime, "hours", true) : 0;

      acc[userId].attendanceDetails[date].totalWorkingHours += workingHours - lunchBreakHours;
      acc[userId].attendanceDetails[date].totalLunchBreakHours += lunchBreakHours;

      if (attendance.loginTime) acc[userId].attendanceDetails[date].punchIn.push(loginTime);
      if (attendance.logoutTime) acc[userId].attendanceDetails[date].punchOut.push(logoutTime);
      if (attendance.lunchInTime) acc[userId].attendanceDetails[date].lunchIn.push(lunchInTime);
      if (attendance.lunchOutTime) acc[userId].attendanceDetails[date].lunchOut.push(lunchOutTime);

      return acc;
    }, {});

    // Convert grouped data to array format and format total working hours and lunch break hours
    const resultData = Object.values(groupedData).map((userData) => {
      const attendanceDetails = Object.values(userData.attendanceDetails).map((data) => {
        data.punchIn.sort((a, b) => new Date(a) - new Date(b));
        data.punchOut.sort((a, b) => new Date(a) - new Date(b));
        data.lunchIn.sort((a, b) => new Date(a) - new Date(b));
        data.lunchOut.sort((a, b) => new Date(a) - new Date(b));

        data.punchIn = data.punchIn.map((time) => moment(time).tz(timezone).format("hh:mm A"));
        data.punchOut = data.punchOut.map((time) => moment(time).tz(timezone).format("hh:mm A"));
        data.lunchIn = data.lunchIn.map((time) => moment(time).tz(timezone).format("hh:mm A"));
        data.lunchOut = data.lunchOut.map((time) => moment(time).tz(timezone).format("hh:mm A"));

        // Check for negative total working hours before formatting
        if (data.totalWorkingHours < 0) {
          data.totalWorkingHours = 0;
        }

        const totalWorkingMinutes = Math.floor(data.totalWorkingHours * 60);
        const workingHours = Math.floor(totalWorkingMinutes / 60);
        const workingMinutes = totalWorkingMinutes % 60;
        data.totalWorkingHours = `${workingHours.toString().padStart(2, "0")}:${workingMinutes.toString().padStart(2, "0")}`;

        const totalLunchBreakMinutes = Math.floor(data.totalLunchBreakHours * 60);
        const lunchHours = Math.floor(totalLunchBreakMinutes / 60);
        const lunchMinutes = totalLunchBreakMinutes % 60;
        data.totalLunchBreakHours = `${lunchHours.toString().padStart(2, "0")}:${lunchMinutes.toString().padStart(2, "0")}`;

        return data;
      });

      return {
        user: userData.user,
        attendanceDetails,
      };
    });

    return res.status(200).json({
      status: 200,
      data: resultData,
    });
  } catch (error) {
    console.error("Error get attendance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.employeeLeaveRequests = async (req, res) => {
  try {
    const authUser = req?.user;

    const date = new Date();
    const personalLeave = req?.query?.personalLeave;

    let query = {
      status: true,
      createdAt: {
        [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
        [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
      },
      companyId: req?.user?.companyId,
      [Op.or]: [{ userId: authUser.userId }, { reportTo: authUser.userId }],
    };

    if (personalLeave === "true") {
      query["userId"] = authUser.userId;
    }

    const leaves = await Leave.findAll({
      distinct: true,
      where: query,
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
          required: true,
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
    });

    return res.status(200).send({
      status: 200,
      data: leaves,
    });
  } catch (error) {
    console.error("Error in dashboard employee leaves:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.todayTaskDetails = async (req, res) => {
  try {
    const authUser = req?.user;
    // Get today's date
    const timezone = req?.user?.companyDetail?.timeZone || "Asia/Kolkata"; // default timezone

    const todayStart = moment().tz(timezone).startOf("day").toDate();
    const todayEnd = moment().tz(timezone).endOf("day").toDate();
    let query = {
      status: true,
      createdAt: {
        [Op.gte]: todayStart, // Start of today
        [Op.lt]: todayEnd, // End of today
      },
      companyId: req?.user?.companyId,
      // userId: authUser?.userId,
      [Op.or]: [{ userId: authUser?.userId }, { assignedBy: authUser?.userId }],
    };

    const tasks = await TaskDetail.findAll({
      distinct: true,
      where: query,
      order: [["TaskId", "DESC"]],
      include: [
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name", "projectId", "prefix"],
          required: true,
        },
        {
          model: Task,
          as: "mainTask",
          attributes: ["name", "startDate", "endDate"],
          required: true,
        },
        {
          model: User,
          as: "assignedByUser",
          attributes: ["firstName", "lastName", "profileImage"],
        },
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName"],
        },
      ],
      limit: 5,
    });

    return res.status(200).send({
      status: 200,
      data: tasks,
    });
  } catch (error) {
    console.error("Error in dashboard employee task:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.dsrDetails = async (req, res) => {
  try {
    const authUser = req?.user;
    const companyId = authUser?.companyId;
    const userId = authUser?.userId;
    const workingHr = authUser?.employeeData?.workDetail?.workingHr || "09:00"; // default to 9:00 if not provided
    const timezone = authUser?.companyDetail?.timeZone || "Asia/Kolkata"; // default timezone

    // Convert working hours to minutes
    const workingMinutes = await timeToMinutes(workingHr);

    // Get current date, today’s and yesterday’s start and end
    const todayStart = moment().tz(timezone).startOf("day").toDate();
    const todayEnd = moment().tz(timezone).endOf("day").toDate();
    let yesterdayStart = moment().tz(timezone).subtract(1, "days").startOf("day").toDate();
    let yesterdayEnd = moment().tz(timezone).subtract(1, "days").endOf("day").toDate();
    const weekStart = moment().tz(timezone).startOf("week").toDate();
    const weekEnd = moment().tz(timezone).endOf("week").toDate();

    // Query filter
    const query = { status: true, companyId: companyId, userId: userId };

    // Check if yesterday is a holiday and find the last working day if necessary
    let { start: lastWorkingStart, end: lastWorkingEnd } = await findLastWorkingDayForAdminDashboard(companyId, yesterdayStart, yesterdayEnd, timezone);

    // Fetch list of present employees from Attendance table for today, yesterday, and week
    const todayPresent = await Attendance.findAll({
      where: {
        ...query,
        loginTime: { [Op.between]: [todayStart, todayEnd] },
      },
      attributes: [
        [Sequelize.fn("DISTINCT", Sequelize.col("userId")), "userId"],
        [Sequelize.fn("DATE", Sequelize.col("loginTime")), "date"],
      ],
      group: ["userId", Sequelize.fn("DATE", Sequelize.col("loginTime"))],
    });

    const yesterdayPresent = await Attendance.findAll({
      where: {
        ...query,
        loginTime: { [Op.between]: [lastWorkingStart, lastWorkingEnd] },
      },
      attributes: [
        [Sequelize.fn("DISTINCT", Sequelize.col("userId")), "userId"],
        [Sequelize.fn("DATE", Sequelize.col("loginTime")), "date"],
      ],
      group: ["userId", Sequelize.fn("DATE", Sequelize.col("loginTime"))],
    });

    const weekPresent = await Attendance.findAll({
      where: {
        ...query,
        loginTime: { [Op.between]: [weekStart, weekEnd] },
      },
      attributes: [
        [Sequelize.fn("DISTINCT", Sequelize.col("userId")), "userId"],
        [Sequelize.fn("DATE", Sequelize.col("loginTime")), "date"],
      ],
      group: ["userId", Sequelize.fn("DATE", Sequelize.col("loginTime"))],
    });

    // Fetch today's DSR records
    const todayDSR = await EmployeeDSR.findAll({
      where: {
        ...query,
        date: { [Op.between]: [todayStart, todayEnd] },
      },
      attributes: ["timeSummary"],
    });

    // Fetch yesterday's (or last working day's) DSR records
    const yesterdayDSR = await EmployeeDSR.findAll({
      where: {
        ...query,
        date: { [Op.between]: [lastWorkingStart, lastWorkingEnd] },
      },
      attributes: ["timeSummary"],
    });

    // Fetch current week's DSR records
    const weekDSR = await EmployeeDSR.findAll({
      where: {
        ...query,
        date: { [Op.between]: [weekStart, weekEnd] },
      },
      attributes: ["timeSummary"],
    });

    // Sum total hours for today, yesterday, and the week
    const todayWorkedMinutes = this.sumTime(todayDSR);
    const yesterdayWorkedMinutes = this.sumTime(yesterdayDSR);
    const weekWorkedMinutes = this.sumTime(weekDSR);

    const expectedTodayHours = todayPresent && workingMinutes > 0 ? minutesToTime(workingMinutes) : "0:00";
    const expectedYesterdayHours = yesterdayPresent && workingMinutes > 0 ? minutesToTime(workingMinutes) : "0:00";
    const weekWorkingMin = workingMinutes * weekPresent?.length;

    const expectedWeekHours = weekPresent && weekWorkingMin > 0 ? minutesToTime(weekWorkingMin) : "0:00";

    // Send response
    return res.status(200).send({
      status: 200,
      data: {
        todayHours: minutesToTime(todayWorkedMinutes) || "0:00",
        expectedTodayHours: expectedTodayHours,
        yesterdayHours: minutesToTime(yesterdayWorkedMinutes) || "0:00",
        expectedYesterdayHours: expectedYesterdayHours,
        weekHours: minutesToTime(weekWorkedMinutes) || "0:00",
        expectedWeekHours: expectedWeekHours,
      },
    });
  } catch (error) {
    console.error("Error in dashboard employee task:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getUserRegularizedLeaves = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "fromDate";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
      isRegularizedByHoliday: false,
      isRegularize: true,
    };

    let date = new Date();

    query["fromDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (!authUser.isAdmin) {
      if (!authUser?.isHr) {
        query["userId"] = authUser.userId;
      }
    }

    const leaves = await Leave.findAll({
      where: query,
      limit: 10,
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["profileImage", "firstName", "lastName"],
          required: true,
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      data: leaves,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.calenderDetail = async (req, res) => {
  try {
    const authUser = req?.user;
    const companyId = authUser?.companyId;
    const userId = authUser?.userId;

    let currentMonthDate = getCurrentMonthDates();

    let fromDate = req?.query?.fromDate || currentMonthDate.startDate;
    let toDate = req?.query?.toDate || currentMonthDate.endDate;

    const leaves = await Leave.findAll({
      where: {
        userId: userId,
        companyId: companyId,
        status: true,
        leaveStatus: "accepted",
        [Op.or]: [
          {
            fromDate: {
              [Op.between]: [fromDate, toDate], // Start date between fromDate and toDate
            },
          },
          {
            toDate: {
              [Op.between]: [fromDate, toDate], // End date between fromDate and toDate
            },
          },
        ],
      },
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["profileImage", "firstName", "lastName"],
          required: true,
        },
        {
          model: LeaveTypeMaster,
          as: "leaveType",
          attributes: ["name"],
        },
      ],
    });

    const holidays = await Holiday.findAll({
      where: {
        companyId: companyId,
        status: true,
        date: {
          [Op.gte]: fromDate, // Greater than or equal to selected date
          [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
        },
      },
    });

    const events = await Event.findAll({
      where: {
        companyId: companyId,
        status: true,
        eventType: "event",
        [Op.or]: [
          {
            startDate: {
              [Op.between]: [fromDate, toDate], // Start date between fromDate and toDate
            },
          },
          {
            endDate: {
              [Op.between]: [fromDate, toDate], // End date between fromDate and toDate
            },
          },
        ],
      },
    });

    const meetings = await Event.findAll({
      where: {
        companyId: companyId,
        status: true,
        eventType: "meeting",
        [Op.or]: [
          {
            startDate: {
              [Op.between]: [fromDate, toDate], // Start date between fromDate and toDate
            },
          },
          {
            endDate: {
              [Op.between]: [fromDate, toDate], // End date between fromDate and toDate
            },
          },
        ],
      },
      include: [
        {
          model: MeetingUser,
          as: "meetingUsersDetail",
          attributes: ["userId", "eventId", "status"],
          required: true,
          where: {
            status: true,
            userId: userId,
          },
        },
      ],
    });

    const taskDetails = await TaskDetail.findAll({
      where: {
        companyId: companyId,
        userId: userId,
        status: true,
        taskStatus: "inProgress",
        startDate: {
          [Op.gte]: fromDate, // Greater than or equal to selected date
          [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
        },
      },
      include: [
        {
          model: Task,
          as: "mainTask",
          attributes: ["name", "startDate", "endDate", "description"],
          required: true,
        },
      ],
    });

    const resultData = {
      leaves: leaves,
      holidays: holidays,
      events: events,
      meetings: meetings,
      taskDetails: taskDetails,
    };

    return res.status(200).json({
      status: 200,
      data: resultData,
    });
  } catch (error) {
    console.error("Error in dashboard get calender details :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
// Helper function to sum total minutes of DSR records
module.exports.sumTime = (records) => {
  let totalMinutes = 0;
  records.forEach((record) => {
    if (record.timeSummary) {
      totalMinutes += timeToMinutes(record.timeSummary);
    }
  });
  return totalMinutes;
};
