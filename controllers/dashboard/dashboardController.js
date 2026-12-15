const { timeToMinutes, minutesToTime, getCurrentMonthDates, findLastWorkingDayForAdminDashboard } = require("../../common/common");
const moment = require("moment-timezone");
const { addErrorHandling } = require("../../common/errorHandling");
const {
  Project,
  TaskDetail,
  Employee,
  Task,
  CategoryMaster,
  LanguageMaster,
  EmployeeLanguageDetail,
  DesignationMaster,
  LeaveTypeMaster,
  User,
  Leave,
  Holiday,
  EmployeePersonalDetail,
  sequelize,
  Attendance,
  JobApplication,
  Interview,
  InterviewDetail,
  EmployeeDSR,
  EmployeeWorkDetail,
  Event,
  InterviewType,
} = require("../../config/database");
const { Op, Sequelize, fn, col, literal } = require("sequelize");

module.exports.dashboardCounts = async (req, res) => {
  try {
    const authUser = req?.user;
    let taskInclude = {};
    if (!authUser?.isAdmin) {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        where: { userId: authUser?.userId, companyId: req?.user?.companyId },
        required: true,
      };
    } else {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        where: { companyId: req?.user?.companyId },
        required: true,
      };
    }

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

    const completedTasks = await Task.count({
      distinct: true,
      where: {
        status: true,
        taskStatus: "completed",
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

    const pendingTasks = await Task.count({
      distinct: true,
      where: {
        status: true,
        taskStatus: "pending",
        companyId: req?.user?.companyId,
      },
      include: taskInclude,
    });

    const activeUsers = await Employee.count({
      where: { status: true, isActive: true, companyId: req?.user?.companyId },
    });
    const inActiveUsers = await Employee.count({
      where: { status: true, isActive: false, companyId: req?.user?.companyId },
    });

    const dashboardCount = {
      completedProjects: completedProjects,
      inProgressProjects: inProgressProjects,
      activeUsers: activeUsers,
      inActiveUsers: inActiveUsers,
      completedTasks: completedTasks,
      inProgressTasks: inProgressTasks,
      pendingTasks: pendingTasks,
    };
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
module.exports.dashboardProjects = async (req, res) => {
  try {
    const authUser = req?.user;
    let taskInclude = {};
    if (!authUser?.isAdmin) {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        where: { userId: authUser?.userId, companyId: req?.user?.companyId },
      };
    } else {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        where: { companyId: req?.user?.companyId },
      };
    }

    const projects = await Project.findAll({
      distinct: true,
      where: { status: true, companyId: req?.user?.companyId },
      order: [["projectId", "DESC"]],
      attributes: ["name", "projectId", "startDate", "endDate", "projectStatus"],
      include: taskInclude,
      limit: 5,
    });

    return res.status(200).send({
      status: 200,
      data: projects,
    });
  } catch (error) {
    console.error("Error in dashboard project list:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.dashboardTasks = async (req, res) => {
  try {
    const authUser = req?.user;
    let taskInclude = {};
    if (!authUser?.isAdmin) {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        where: { userId: authUser?.userId, companyId: req?.user?.companyId },
      };
    } else {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        where: { companyId: req?.user?.companyId },
      };
    }

    const tasks = await Task.findAll({
      distinct: true,
      where: { status: true, companyId: req?.user?.companyId },
      order: [["TaskId", "DESC"]],
      attributes: ["name", "startDate", "endDate", "taskStatus", "categoryId"],
      include: [
        taskInclude,
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name"],
          required: true,
        },
        {
          model: CategoryMaster,
          as: "categoryDetail",
          attributes: ["name"],
        },
      ],
      limit: 10,
    });
    return res.status(200).send({
      status: 200,
      data: tasks,
    });
  } catch (error) {
    console.error("Error in dashboard task list:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.technologyWiseEmployees = async (req, res) => {
  try {
    const languages = await LanguageMaster.findAll({
      distinct: true,
      where: { status: true, companyId: req?.user?.companyId },
      include: [
        {
          model: EmployeeLanguageDetail,
          as: "employeeLanguageDetail",
          required: true,
        },
      ],
      attributes: ["name"],
    });

    let labels = [];
    let series = [];
    languages.map((language) => {
      labels.push(language?.dataValues?.name);
      series.push(language?.dataValues?.employeeLanguageDetail?.length || 0);
    });
    return res.status(200).send({
      status: 200,
      data: { labels: labels, series: series },
    });
  } catch (error) {
    console.error("Error in dashboard technology wise employee list:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.designationWiseEmployees = async (req, res) => {
  try {
    const designations = await DesignationMaster.findAll({
      distinct: true,
      where: { status: true, companyId: req?.user?.companyId },
      include: [
        {
          model: Employee,
          as: "employees",
        },
      ],
      attributes: ["name"],
    });

    let labels = [];
    let series = [];
    designations.map((designation) => {
      labels.push(designation?.dataValues?.name);
      series.push(designation?.dataValues?.employees?.length || 0);
    });
    return res.status(200).send({
      status: 200,
      data: { labels: labels, series: series },
    });
  } catch (error) {
    console.error("Error in dashboard designation wise employee list:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.leaveRequests = async (req, res) => {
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
    };

    if (personalLeave === "true") {
      query["userId"] = authUser.userId;
    }

    const leaves = await Leave.findAll({
      distinct: true,
      where: query,
      order: [["createdAt", "DESC"]],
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
module.exports.holidayList = async (req, res) => {
  try {
    const date = new Date();
    const holidays = await Holiday.findAll({
      where: {
        status: true,
        date: {
          [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
          [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
        },
        companyId: req?.user?.companyId,
      },
      attributes: ["name", "date"],
    });

    return res.status(200).send({
      status: 200,
      data: holidays,
    });
  } catch (error) {
    console.error("Error in dashboard employee leaves:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.birthdayList = async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1; // Months are zero-based

    const birthday = await Employee.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
        isActive: true,
      },
      include: [
        {
          model: EmployeePersonalDetail,
          as: "personalInformation",
          attributes: ["birthDate"],
          where: sequelize.literal(
            `MONTH(birthDate) = ${currentMonth}` // Check for current month only
          ),
          required: true,
        },
      ],
      attributes: ["firstName", "lastName", "profileImage"],
    });

    return res.status(200).send({
      status: 200,
      data: birthday,
    });
  } catch (error) {
    console.error("Error in dashboard employee leaves:", error);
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
    });
    const resultData = {
      leaves: leaves,
      holidays: holidays,
      events: events,
      meetings: meetings,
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
module.exports.HRDashboardCount = async (req, res) => {
  try {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    const startOfMonth = new Date(currentYear, currentMonth, 1); // Start of current month
    const endOfMonth = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999); // End of current month

    // Get Current year holiday count
    const holidayCount = await Holiday.count({
      where: {
        status: true,
        date: {
          [Op.between]: [new Date(`${currentYear}-01-01`), new Date(`${currentYear}-12-31`)],
        },
        companyId: req?.user?.companyId,
      },
    });

    // Get leave request count for current month where leaveStatus is "pending"
    const leaveCount = await Leave.count({
      distinct: true,
      where: {
        status: true,
        leaveStatus: "pending", // Only count pending leave requests
        fromDate: {
          // [Op.between]: [startOfMonth, endOfMonth],
          [Op.gte]: startOfMonth, // Greater than or equal to start of month
          [Op.lte]: endOfMonth, //
        },
        companyId: req?.user?.companyId,
      },
    });

    // Get current day absent employee count
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0); // Start of today
    const endOfDay = new Date(currentDate);
    endOfDay.setHours(23, 59, 59, 999); // End of today

    let subQuery = {
      status: true,
      createdAt: {
        [Op.between]: [currentDate, endOfDay],
      },
    };

    const users = await User.findAll({
      distinct: true,
      where: { status: true, isAdmin: false, companyId: req?.user?.companyId },
      include: [
        {
          model: Attendance,
          where: subQuery,
          as: "attendanceData",
          required: false,
        },
      ],
    });

    const userData = users.map((item) => item.dataValues);
    const absentEmp = userData.filter((user) => !user?.attendanceData?.length);

    // Get new joining count for the current month
    const newJoiningCount = await JobApplication.count({
      where: {
        applicationStatus: "hired",
        updatedAt: {
          [Op.between]: [startOfMonth, endOfMonth],
        },
        companyId: req?.user?.companyId,
      },
    });

    // Get Total Employee Count
    const totalEmpCount = await Employee.count({
      where: { isActive: true, status: true, companyId: req?.user?.companyId },
    });

    const femaleEmpCount = await Employee.count({
      where: {
        isActive: true,
        status: true,
        gender: "female",
        companyId: req?.user?.companyId,
      },
    });

    const maleEmpCount = await Employee.count({
      where: {
        isActive: true,
        status: true,
        gender: "male",
        companyId: req?.user?.companyId,
      },
    });

    // Get Job Application Count for each applicationStatus in the current month
    const jobApplicationCount = await JobApplication.findAll({
      where: {
        createdAt: {
          [Op.between]: [startOfMonth, endOfMonth], // Current month range
        },
        companyId: req?.user?.companyId,
        status: true,
      },
      attributes: [
        "applicationStatus", // Group by applicationStatus
        [Sequelize.fn("COUNT", Sequelize.col("applicationStatus")), "count"], // Count for each status
      ],
      group: ["applicationStatus"], // Group by applicationStatus to get the count for each status
    });

    const timezone = req?.user?.companyDetail?.timeZone;

    const startOfMonthMoment = moment.tz(timezone).startOf("month").format("YYYY-MM-DD");
    const endOfMonthMoment = moment.tz(timezone).endOf("month").format("YYYY-MM-DD");

    const interviewScheduledCount = await Interview.count({
      where: {
        interviewDate: {
          [Op.gte]: startOfMonthMoment, // Greater than or equal to start of month
          [Op.lte]: endOfMonthMoment, // Less than or equal to end of month
        },
        companyId: req?.user?.companyId,
        status: true,
      },
    });
    return res.status(200).send({
      status: 200,
      data: {
        holidayCount,
        leaveCount,
        absentEmpCount: absentEmp?.length || 0,
        newJoiningCount,
        totalEmpCount,
        femaleEmpCount,
        maleEmpCount,
        jobApplicationCount,
        interviewScheduledCount,
      },
    });
  } catch (error) {
    console.error("Error in HRDashboardCount:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getRegularizedLeaves = async (req, res) => {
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

module.exports.getDeficiencyDetail = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "fromDate";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];

    const authUser = req?.user;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
      [Op.or]: [{ isDSRLeave: true }, { isAttendanceLeave: true }],
    };

    let date = new Date();

    query["fromDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    let leaves = await Leave.findAll({
      where: query,
      attributes: ["leaveId", "fromDate", "toDate", "userId", "isDSRLeave", "isAttendanceLeave"],
      limit: 10,
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["profileImage", "firstName", "lastName"],
          include: [
            {
              model: EmployeeWorkDetail,
              as: "employeeWorkDetails",
              attributes: ["breakHr", "workingHr", "shiftStartTime"],
              required: true,
            },
          ],
          required: true,
        },
        {
          model: Attendance,
          as: "attendanceDetail",
          attributes: [
            "loginTime",
            "lunchInTime",
            "lunchOutTime",
            "logoutTime",
            // Total working hours in hh:mm format
            [
              literal(`
                SEC_TO_TIME(TIMESTAMPDIFF(SECOND, loginTime, logoutTime))
              `),
              "totalWorkingHours",
            ],
            // Lunch break in hh:mm format
            [
              literal(`
                SEC_TO_TIME(TIMESTAMPDIFF(SECOND, lunchInTime, lunchOutTime))
              `),
              "lunchBreak",
            ],
          ],
          where: {
            [Op.or]: [
              Sequelize.where(fn("DATE", col("attendanceDetail.loginTime")), fn("DATE", col("Leave.fromDate"))),
              Sequelize.where(fn("DATE", col("attendanceDetail.lunchInTime")), fn("DATE", col("Leave.fromDate"))),
            ],
          },
        },
        {
          model: EmployeeDSR,
          as: "dsrDetail",
          required: false,

          where: {
            [Op.and]: [Sequelize.where(fn("DATE", col("dsrDetail.date")), fn("DATE", col("Leave.fromDate")))],
          },
        },
      ],

      order: [order],
    });

    // Set the company's time zone
    const timezone = req?.user?.companyDetail?.timeZone;
    let formattedLeaves = [];
    for (let leave of leaves) {
      leave = leave.toJSON();

      let attendanceDetail = [];
      leave.attendanceDetail.map((detail) => {
        const loginTime = detail.loginTime ? moment(detail.loginTime).tz(timezone).format("hh:mm A") : null;
        const lunchInTime = detail.lunchInTime ? moment(detail.lunchInTime).tz(timezone).format("hh:mm A") : null;
        const lunchOutTime = detail.lunchOutTime ? moment(detail.lunchOutTime).tz(timezone).format("hh:mm A") : null;
        const logoutTime = detail.logoutTime ? moment(detail.logoutTime).tz(timezone).format("hh:mm A") : null;

        attendanceDetail.push({
          ...detail,
          loginTime,
          lunchInTime,
          lunchOutTime,
          logoutTime,
        });
      });

      // Check if any object has a lunchBreak
      const hasLunchBreak = attendanceDetail.some((att) => att.lunchBreak !== null && att.lunchBreak !== undefined);

      // If no object has a lunchBreak, add default breakHr to one object
      if (!hasLunchBreak) {
        const defaultBreakHr = leave?.userName?.employeeWorkDetails?.breakHr ? "-" + leave?.userName?.employeeWorkDetails?.breakHr : "-"; // Fallback to "01:00" if breakHr is missing
        if (attendanceDetail.length > 0) {
          // Add default breakHr to the first object in the array
          attendanceDetail[0].lunchBreak = defaultBreakHr;
        }
      }

      leave.attendanceDetail = attendanceDetail;
      formattedLeaves.push(leave);
    }

    return res.status(200).json({
      status: 200,
      data: formattedLeaves,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.upcomingInterviews = async (req, res) => {
  try {
    const currentDate = new Date();

    const authUser = req?.user;
    let includes = [
      {
        model: JobApplication,
        as: "applicationData",
        where: { applicationStatus: "interview_scheduled" },
        attributes: ["firstName", "lastName", "designation", "document", "applicationStatus"],
      },
      {
        model: InterviewType,
        as: "interviewTypeDetails",
        attributes: ["interviewTypeId", "interviewType"],
        required: false,
      },
    ];

    if (!authUser?.isAdmin && !authUser?.isHr) {
      includes.push({
        model: InterviewDetail,
        as: "interviewDetailData",
        attributes: ["interviewerId"],
        include: [
          {
            model: User,
            as: "interviewerDetail",
            attributes: ["firstName", "lastName"],
            required: true,
          },
        ],
        where: {
          interviewerId: authUser?.userId,
          interviewStatus: { [Op.eq]: null },
        },
        required: true,
      });
    } else {
      includes.push({
        model: InterviewDetail,
        as: "interviewDetailData",
        attributes: ["interviewerId"],
        where: { interviewStatus: { [Op.eq]: null } },
        include: [
          {
            model: User,
            as: "interviewerDetail",
            attributes: ["firstName", "lastName"],
            required: true,
          },
        ],
      });
    }

    const interviews = await Interview.findAll({
      distinct: true,
      where: {
        status: true,
        interviewDate: {
          [Sequelize.Op.gte]: currentDate,
        },
        companyId: req?.user?.companyId,
      },
      include: includes,
      order: [
        ["interviewDate", "ASC"],
        ["startTime", "ASC"],
      ],
    });

    return res.status(200).send({
      status: 200,
      data: interviews,
    });
  } catch (error) {
    console.error("Error in dashboard employee upcoming interviews:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.monthWiseInterviews = async (req, res) => {
  try {
    // Get the current year
    const currentYear = new Date().getFullYear();

    // Query data, group by month, and count records for the current year
    const interviews = await Interview.findAll({
      attributes: [
        [sequelize.fn("MONTH", sequelize.col("interviewDate")), "month"],
        [sequelize.fn("COUNT", "*"), "count"],
      ],
      where: {
        interviewDate: {
          [Op.and]: [
            { [Op.gte]: new Date(`${currentYear}-01-01`) }, // Start of the year
            { [Op.lte]: new Date(`${currentYear}-12-31`) }, // End of the year
          ],
        },
        companyId: req?.user?.companyId,
      },
      group: [sequelize.fn("MONTH", sequelize.col("interviewDate"))],
      raw: true,
    });
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const monthCounts = {};
    interviews.forEach((data) => {
      monthCounts[data.month] = data.count;
    });

    const series = months.map((month) => {
      return monthCounts[month] || 0;
    });
    return res.status(200).send({
      status: 200,
      data: series,
    });
  } catch (error) {
    console.error("Error in dashboard employee leaves:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.monthWiseHired = async (req, res) => {
  try {
    // Get the current year
    const currentYear = new Date().getFullYear();

    // Query data, group by month, and count records for the current year
    const interviews = await JobApplication.findAll({
      attributes: [
        [sequelize.fn("MONTH", sequelize.col("updatedAt")), "month"],
        [sequelize.fn("COUNT", "*"), "count"],
      ],
      where: {
        applicationStatus: "hired",
        updatedAt: {
          [Op.and]: [
            { [Op.gte]: new Date(`${currentYear}-01-01`) }, // Start of the year
            { [Op.lte]: new Date(`${currentYear}-12-31`) }, // End of the year
          ],
        },
        companyId: req?.user?.companyId,
      },
      group: [sequelize.fn("MONTH", sequelize.col("updatedAt"))],
      raw: true,
    });
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const monthCounts = {};
    interviews.forEach((data) => {
      monthCounts[data.month] = data.count;
    });
    const series = months.map((month) => {
      return monthCounts[month] || 0;
    });
    return res.status(200).send({
      status: 200,
      data: series,
    });
  } catch (error) {
    console.error("Error in dashboard employee leaves:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.todaysJoinAndWorkAnniversaryList = async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1; // Months are zero-based
    const currentDay = currentDate.getDate();

    const todayEmployees = await Employee.findAll({
      where: {
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
        [Op.and]: [
          sequelize.where(sequelize.fn("MONTH", sequelize.col("joiningDate")), currentMonth),
          sequelize.where(sequelize.fn("DAY", sequelize.col("joiningDate")), currentDay),
        ],
      },
      attributes: ["firstName", "lastName", "profileImage", "joiningDate", "userId"],
    });

    // Process the data to determine if they joined today or have a work anniversary
    const result = todayEmployees.map((employee) => {
      let status = "";
      const joiningDate = new Date(employee.joiningDate);

      if (joiningDate.getFullYear() === currentDate.getFullYear()) {
        status = "Joined Today";
      } else {
        status = "Work Anniversary";
      }

      return {
        firstName: employee.firstName,
        lastName: employee.lastName,
        profileImage: employee.profileImage,
        userId: employee.userId,
        status,
      };
    });

    return res.status(200).send({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.error("Error in fetching today's joined and work anniversary details:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
// Main dsrDetails function to calculate average hours for all employees with holiday handling for yesterday
module.exports.adminDashboardDsrDetails = async (req, res) => {
  try {
    const authUser = req?.user;
    const companyId = authUser?.companyId;

    const timezone = authUser?.companyDetail?.timeZone || "Asia/Kolkata"; // default timezone

    // Get start and end of today, yesterday, and the current week
    const todayStart = moment().tz(timezone).startOf("day").toDate();
    const todayEnd = moment().tz(timezone).endOf("day").toDate();

    let yesterdayStart = moment().tz(timezone).subtract(1, "days").startOf("day").toDate();
    let yesterdayEnd = moment().tz(timezone).subtract(1, "days").endOf("day").toDate();

    const weekStart = moment().tz(timezone).startOf("week").toDate();
    const weekEnd = moment().tz(timezone).endOf("week").toDate();

    // Query without userId to fetch all employees' records
    const query = {
      status: true,
      companyId,
    };

    // Check if yesterday is a holiday and find the last working day if necessary

    let { start: lastWorkingStart, end: lastWorkingEnd } = await findLastWorkingDayForAdminDashboard(companyId, yesterdayStart, yesterdayEnd, timezone);

    // Fetch list of present employees from Attendance table for today, yesterday, and week
    const todayPresentEmployees = await Attendance.findAll({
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

    const yesterdayPresentEmployees = await Attendance.findAll({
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

    const weekPresentEmployees = await Attendance.findAll({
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

    // Extract userIds of present employees and store only unique values using Set
    const todayPresentUserIds = todayPresentEmployees.map((emp) => emp.userId);

    const yesterdayPresentUserIds = yesterdayPresentEmployees.map((emp) => emp.userId);

    const weekPresentUserIds = weekPresentEmployees.map((emp) => emp.userId);

    // Fetch today's DSR records for all present employees
    const todayDSR = await EmployeeDSR.findAll({
      where: {
        ...query,
        userId: { [Op.in]: todayPresentUserIds },
        date: { [Op.between]: [todayStart, todayEnd] },
      },
      attributes: ["userId", "timeSummary"],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["employeeId", "isActive"],
              include: [
                {
                  model: EmployeeWorkDetail,
                  as: "workDetail",
                  attributes: ["workingHr"],
                  required: true,
                },
              ],
            },
          ],
        },
      ],
    });

    // Similarly, fetch DSR records for yesterday and week
    const yesterdayDSR = await EmployeeDSR.findAll({
      where: {
        ...query,
        userId: { [Op.in]: yesterdayPresentUserIds },
        date: { [Op.between]: [lastWorkingStart, lastWorkingEnd] },
      },
      attributes: ["userId", "timeSummary"],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["employeeId", "isActive"],
              include: [
                {
                  model: EmployeeWorkDetail,
                  as: "workDetail",
                  attributes: ["workingHr"],
                  required: true,
                },
              ],
            },
          ],
        },
      ],
    });

    const weekDSR = await EmployeeDSR.findAll({
      where: {
        ...query,
        userId: { [Op.in]: weekPresentUserIds },
        date: { [Op.between]: [weekStart, weekEnd] },
      },
      attributes: ["userId", "timeSummary"],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["userId"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["employeeId", "isActive"],
              include: [
                {
                  model: EmployeeWorkDetail,
                  as: "workDetail",
                  attributes: ["workingHr"],
                  required: true,
                },
              ],
            },
          ],
        },
      ],
    });

    // Sum time for each period considering employee working hours
    const todaySum = this.sumDsrTimeByEmployee(todayDSR);
    const todayPresentSum = await this.sumTotalWorkTimeByEmployee(todayPresentUserIds);

    const yesterdaySum = this.sumDsrTimeByEmployee(yesterdayDSR);
    const yesterdayPresentSum = await this.sumTotalWorkTimeByEmployee(yesterdayPresentUserIds);

    const weekSum = this.sumDsrTimeByEmployee(weekDSR);
    const weekPresentSum = await this.sumTotalWorkTimeByEmployeeForWeek(weekPresentUserIds);

    // Calculate total worked minutes and  expected working minutes
    //today
    const { totalWorkedMinutes: todayTotal } = this.calculateTotalWorkedMinutes(todaySum);

    const { averageExpectedMinutes: todayExpectedAvg } = this.calculateExpectedMinutes(todayPresentSum);

    //yesterday

    const { totalWorkedMinutes: yesterdayTotal } = this.calculateTotalWorkedMinutes(yesterdaySum);

    const { averageExpectedMinutes: yesterdayExpectedAvg } = this.calculateExpectedMinutes(yesterdayPresentSum);

    //week
    const { totalWorkedMinutes: weekTotal } = this.calculateTotalWorkedMinutes(weekSum);

    const { averageExpectedMinutes: weekExpectedAvg } = this.calculateExpectedMinutes(weekPresentSum);

    // Convert total and average minutes back to hh:mm format
    const totalTodayHours = minutesToTime(todayTotal);
    const todayExpectedHours = minutesToTime(Math.round(todayExpectedAvg));
    const totalYesterdayHours = minutesToTime(yesterdayTotal);
    const yesterdayExpectedHours = minutesToTime(Math.round(yesterdayExpectedAvg));
    const totalWeekHours = minutesToTime(weekTotal);
    const weekExpectedHours = minutesToTime(Math.round(weekExpectedAvg));

    // Send response with total and average hours for today, yesterday, and week
    return res.status(200).send({
      status: 200,
      data: {
        todayTotalHours: totalTodayHours || "0:00",
        todayExpectedHours: todayExpectedHours || "0:00",
        yesterdayTotalHours: totalYesterdayHours || "0:00",
        yesterdayExpectedHours: yesterdayExpectedHours || "0:00",
        weekTotalHours: totalWeekHours || "0:00",
        weekExpectedHours: weekExpectedHours || "0:00",
        todayDSREnteredUserCount: todayPresentUserIds.length,
      },
    });
  } catch (error) {
    console.error("Error in calculating total DSR hours:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Helper function to sum hours for all employees, considering employee working hours from EmployeeWorkDetail
module.exports.sumDsrTimeByEmployee = (records) => {
  const sumTime = {};
  records.forEach((record) => {
    const userId = record.userId;

    if (!sumTime[userId]) {
      sumTime[userId] = 0;
    }

    if (record.timeSummary) {
      sumTime[userId] += timeToMinutes(record.timeSummary); // Add actual time worked
    }
  });
  return { sumTime };
};

module.exports.sumTotalWorkTimeByEmployee = async (userIds) => {
  const employeeWorkingHours = {}; // To store working hours from EmployeeWorkDetail

  const records = await EmployeeWorkDetail.findAll({
    where: { userId: userIds, status: true },
  });

  records.forEach((record) => {
    const userId = record.userId;
    const employeeWorkingHr = record?.workingHr || "09:00"; // Default to "09:00" if not provided

    // Convert employee working hours to minutes
    const workingMinutes = timeToMinutes(employeeWorkingHr);
    employeeWorkingHours[userId] = workingMinutes; // Store employee's expected working hours
  });
  return { employeeWorkingHours };
};

module.exports.sumTotalWorkTimeByEmployeeForWeek = async (userIds) => {
  const employeeWorkingHours = {}; // To store total working hours per user

  // Fetch all records for the given userIds where the status is true

  for (const data of userIds) {
    const record = await EmployeeWorkDetail.findOne({
      where: {
        userId: data,
        status: true,
      },
    });

    const userId = record?.userId;
    const employeeWorkingHr = record?.workingHr || "09:00"; // Default to "09:00" if not provided

    // Convert employee working hours to minutes
    const workingMinutes = timeToMinutes(employeeWorkingHr);

    // Sum the working hours if the userId already exists, or initialize it
    if (employeeWorkingHours[userId]) {
      employeeWorkingHours[userId] += workingMinutes; // Add to existing total
    } else {
      employeeWorkingHours[userId] = workingMinutes; // Initialize new entry
    }
  }

  return { employeeWorkingHours }; // Return the total working hours for each user
};

// Helper function to calculate total and average time considering working hours
module.exports.calculateTotalWorkedMinutes = (sumTimeData) => {
  const { sumTime } = sumTimeData;
  const employeeIds = Object.keys(sumTime);

  let totalWorkedMinutes = 0;

  employeeIds.forEach((userId) => {
    totalWorkedMinutes += sumTime[userId];
  });

  return { totalWorkedMinutes };
};

// Helper function to calculate total and average time considering working hours
module.exports.calculateExpectedMinutes = (sumTimeData) => {
  const { employeeWorkingHours } = sumTimeData;
  const employeeIds = Object.keys(employeeWorkingHours);

  let totalExpectedMinutes = 0; // Sum of all employees' workingHr

  employeeIds.forEach((userId) => {
    totalExpectedMinutes += employeeWorkingHours[userId]; // Add expected working hours
  });

  const averageExpectedMinutes = totalExpectedMinutes; // Average expected working hours

  return { averageExpectedMinutes };
};
