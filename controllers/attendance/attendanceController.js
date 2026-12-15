const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { Attendance, User, sequelize } = require("../../config/database");
const moment = require("moment/moment");
const { calculateWorkingHours, calculateAttendance } = require("../../common/calculateWorkingHours");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getUserAttendances = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const pageSize = parseInt(req.query.pageSize, 10) || 10;
    const authUser = req?.user;
    const sort = req?.query?.sortedColumn || "attendanceId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const isGetAllData = req?.query?.isGetAllData || false;

    let order = [sort, sortOrder];
    let query = {
      status: true,
      userId: authUser?.userId,
      createdAt: {
        [Op.gte]: new Date(new Date().getFullYear(), new Date().getMonth(), 1), // Start of current month
        [Op.lt]: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1), // Start of next month
      },
      companyId: req?.user?.companyId,
    };

    const attendances = await Attendance.findAll({
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [order],
    });

    // Set the company's time zone
    const timezone = req?.user?.companyDetail?.timeZone;

    // Group data by date
    const groupedData = attendances.reduce((acc, attendance) => {
      const date = moment(attendance.createdAt).tz(timezone).format("YYYY-MM-DD");
      if (!acc[date]) {
        acc[date] = {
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

      acc[date].totalWorkingHours += workingHours - lunchBreakHours; // Subtract lunch break hours from working hours
      acc[date].totalLunchBreakHours += lunchBreakHours;

      if (attendance.loginTime) acc[date].punchIn.push(loginTime);
      if (attendance.logoutTime) acc[date].punchOut.push(logoutTime);
      if (attendance.lunchInTime) acc[date].lunchIn.push(lunchInTime);
      if (attendance.lunchOutTime) acc[date].lunchOut.push(lunchOutTime);

      return acc;
    }, {});

    // Convert grouped data to array format and format total working hours and lunch break hours
    const resultData = Object.values(groupedData).map((data) => {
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

    if (isGetAllData) {
      return res.status(200).json({
        status: 200,
        data: resultData,
      });
    } else {
      // Pagination
      const paginatedData = resultData.slice((page - 1) * pageSize, page * pageSize);
      const count = resultData.length;

      return res.status(200).json({
        status: 200,
        page: page,
        pageSize: pageSize,
        data: paginatedData,
        count: count,
      });
    }
  } catch (error) {
    console.error("Error get attendance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAttendancesNew = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    let query = {
      status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };
    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };
    const date = new Date(req?.query?.date) || new Date();
    subQuery["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    const search = req?.query?.search;

    if (search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + search + "%" } }, { lastName: { [Op.like]: "%" + search + "%" } }];
    }

    const users = await User.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Attendance,
          where: subQuery,
          as: "attendanceData",
          required: false,
        },
      ],
    });

    if (users?.rows?.length) {
      result = [];
      for (let usr of users?.rows) {
        usr = usr.toJSON();
        usr.attendanceData = await calculateWorkingHours(usr?.attendanceData);
        result.push(usr);
      }

      return res.status(200).json({
        status: 200,
        page: page,
        pageSize: pageSize,
        data: result,
        count: users?.count,
      });
    }
  } catch (error) {
    console.error("Error get attendance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAttendancesReport = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const timezone = req?.user?.companyDetail?.timeZone;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;
    const authUser = req?.user;

    const search = req?.query?.search;
    let query = {
      // status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };
    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + search + "%" } }, { lastName: { [Op.like]: "%" + search + "%" } }];
    }

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    // const date = new Date(req?.query?.date) || new Date();
    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    subQuery["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (fromDate && toDate) {
      subQuery["createdAt"] = {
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
          model: Attendance,
          where: subQuery,
          as: "attendanceData",
          required: false,
        },
      ],
    });

    if (result?.rows?.length) {
      resultFinal = [];
      for (let usr of result?.rows) {
        usr = usr.toJSON();
        usr.attendanceData = await calculateAttendance(usr?.attendanceData, timezone);
        resultFinal.push(usr);
      }

      return res.status(200).json({
        status: 200,
        page: page,
        pageSize: pageSize,
        data: resultFinal,
        count: result?.count,
      });
    } else {
      return res.status(200).json({
        status: 200,
        page: page,
        pageSize: pageSize,
        data: [],
        count: 0,
      });
    }
  } catch (error) {
    console.error("Error get attendance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAttendancesReportExport = async (req, res) => {
  try {
    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    const timezone = req?.user?.companyDetail?.timeZone;

    const userId = req?.query?.userId;
    const authUser = req?.user;

    let query = {
      // status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };
    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (!authUser?.isAdmin && !authUser?.isHr) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }
    const search = req?.query?.search;
    if (search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + search + "%" } }, { lastName: { [Op.like]: "%" + search + "%" } }];
    }

    // const date = new Date(req?.query?.date) || new Date();
    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    subQuery["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (fromDate && toDate) {
      subQuery["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }
    let result = await User.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: Attendance,
          where: subQuery,
          as: "attendanceData",
          required: false,
        },
      ],
    });

    if (result?.length) {
      resultFinal = [];

      for (let usr of result) {
        usr = usr.toJSON();
        usr.attendanceData = await calculateAttendance(usr?.attendanceData, timezone);
        resultFinal.push(usr);
      }

      return res.status(200).json({
        status: 200,
        data: resultFinal,
      });
    }
  } catch (error) {
    console.error("Error get attendance export report:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAttendancesAllExport = async (req, res) => {
  try {
    let query = {
      status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };
    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };
    const date = new Date(req?.query?.date) || new Date();
    subQuery["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    const search = req?.query?.search;

    if (search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + search + "%" } }, { lastName: { [Op.like]: "%" + search + "%" } }];
    }

    const users = await User.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: Attendance,
          where: subQuery,
          as: "attendanceData",
          required: false,
        },
      ],
    });

    if (users?.length) {
      result = [];
      for (let usr of users) {
        usr = usr.toJSON();
        usr.attendanceData = await calculateWorkingHours(usr?.attendanceData);
        result.push(usr);
      }

      return res.status(200).json({
        status: 200,
        data: result,
      });
    }
  } catch (error) {
    console.error("Error get attendance all for export:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTodayAttendance = async (req, res) => {
  try {
    const authUser = req?.user;
    const currentDate = moment().format("YYYY-MM-DD");
    const attendances = await Attendance.findAll({
      where: {
        status: true,
        userId: authUser?.userId,
        createdAt: {
          [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
          [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
        },
        companyId: req?.user?.companyId,
      },
      order: [["createdAt", "ASC"]],
    });

    let totalWorkingHours = 0;
    let totalBreakHours = 0;

    attendances.forEach((attendance) => {
      if (attendance.loginTime && attendance.logoutTime) {
        totalWorkingHours += moment(attendance.logoutTime).diff(moment(attendance.loginTime), "hours", true);
      }
      if (attendance.lunchInTime && attendance.lunchOutTime) {
        totalBreakHours += moment(attendance.lunchOutTime).diff(moment(attendance.lunchInTime), "hours", true);
      }
    });

    const totalBreakMinutes = Math.floor(totalBreakHours * 60);
    const totalBreakHoursFormatted = `${Math.floor(totalBreakMinutes / 60)
      .toString()
      .padStart(2, "0")}:${(totalBreakMinutes % 60).toString().padStart(2, "0")}`;

    // Subtract total break hours from total working hours to get net working hours
    const netWorkingHours = totalWorkingHours - totalBreakHours;
    const netWorkingMinutes = Math.floor(netWorkingHours * 60);

    let netWorkingHoursFormatted = `${Math.floor(netWorkingMinutes / 60)
      .toString()
      .padStart(2, "0")}:${(netWorkingMinutes % 60).toString().padStart(2, "0")}`;

    // Check for negative net working hours
    if (netWorkingHours < 0) {
      netWorkingHoursFormatted = "00:00";
    }

    return res.status(200).json({
      status: 200,
      data: {
        today: attendances,
        totalWorkingHours: netWorkingHoursFormatted,
        totalBreakHours: totalBreakHoursFormatted,
      },
    });
  } catch (error) {
    console.error("Error get attendance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getDatewiseAttendance = async (req, res) => {
  try {
    const authUser = req?.user;
    const isShiftEndNextDay = authUser?.employeeData?.workDetail?.isShiftEndNextDay;
    const date = moment(req?.params?.date).format("YYYY-MM-DD");
    const attendances = await Attendance.findAll({
      where: {
        status: true,
        userId: authUser?.userId,
        createdAt: {
          [Op.gte]: date, // Use greater than or equal to (Op.gte) for the current date
          [Op.lt]: moment(date).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
        },
        companyId: req?.user?.companyId,
      },
      order: [["createdAt", "ASC"]],
    });

    let maxLogoutTime; // Declare maxLogoutTime variable

    if (isShiftEndNextDay) {
      // Get the next day's logout time if the shift ends the next day
      const nextDayAttendance = await Attendance.findAll({
        where: {
          userId: authUser?.userId,
          loginTime: {
            [Op.gte]: moment(date).add(1, "days").startOf("day").toDate(),
            [Op.lte]: moment(date).add(1, "days").endOf("day").toDate(),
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
          userId: authUser?.userId,
          loginTime: {
            [Op.gte]: moment(date).startOf("day").toDate(),
            [Op.lte]: moment(date).endOf("day").toDate(),
          },
        },
        attributes: [[sequelize.fn("MAX", sequelize.col("logoutTime")), "maxLogoutTime"]],
        raw: true,
      });

      maxLogoutTime = previousDayLogoutTime[0]?.maxLogoutTime;
    }

    let totalWorkingHours = 0;
    if (attendances?.length) {
      if (attendances[0].loginTime && maxLogoutTime) {
        totalWorkingHours += moment(maxLogoutTime).diff(moment(attendances[0].loginTime), "hours", true);
      }
    }

    const netWorkingMinutes = Math.floor(totalWorkingHours * 60);

    let netWorkingHoursFormatted = `${Math.floor(netWorkingMinutes / 60)
      .toString()
      .padStart(2, "0")}:${(netWorkingMinutes % 60).toString().padStart(2, "0")}`;
    // Check for negative net working hours
    if (totalWorkingHours < 0) {
      netWorkingHoursFormatted = "00:00";
    }

    return res.status(200).json({
      status: 200,
      data: {
        today: attendances,
        totalWorkingHours: netWorkingHoursFormatted,
      },
    });
  } catch (error) {
    console.error("Error get attendance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.addLoginLogoutEntry = async (req, res) => {
  try {
    const user = req?.user;
    const status = req?.params?.status;

    if (!user?.isAdmin) {
      let attendanceObj = {};
      attendanceObj.userId = user.userId;
      attendanceObj.loginTime = new Date();
      attendanceObj.createdBy = attendanceObj.updatedBy = user?.userId;
      attendanceObj.companyId = req?.user?.companyId;

      if (status === "login") {
        const currentDate = moment().format("YYYY-MM-DD");

        // Check if the employee already has a punch-in for the current day
        const existingAttendance = await Attendance.findOne({
          where: {
            userId: user?.userId,
            loginTime: {
              [Op.gte]: currentDate,
              [Op.lt]: moment(currentDate).add(1, "days").toDate(),
            },
            companyId: req?.user?.companyId,
          },
          order: [["createdAt", "DESC"]],
        });

        // Only apply late check if this is the first punch-in for the day
        if (!existingAttendance) {
          // const employeeWorkDetail = await EmployeeWorkDetail.findOne({
          //   where: {
          //     userId: user?.userId,
          //     companyId: req?.user?.companyId,
          //   },
          // });
          // if (employeeWorkDetail) {
          //   const { shiftStartTime, graceTime, isLateMark } =
          //     employeeWorkDetail; // Employee's start time and grace period
          // if (isLateMark) {
          //   // Construct the expected start time using today's date with the shift start time
          //   const expectedStartTime = moment()
          //     .set({
          //       hour: moment(shiftStartTime, "HH:mm").hour(),
          //       minute: moment(shiftStartTime, "HH:mm").minute(),
          //       second: 0,
          //       millisecond: 0,
          //     })
          //     .add(graceTime, "minutes"); // Subtract grace time from the expected start time
          //   // Use only the time part for punchInTime by combining today's date with the loginTime's time part
          //   const punchInTime = moment(attendanceObj.loginTime).set({
          //     year: moment().year(),
          //     month: moment().month(),
          //     date: moment().date(),
          //   });
          //   // If punchInTime is after the expectedStartTime, mark isLate as true
          //   if (punchInTime.isAfter(expectedStartTime)) {
          //     attendanceObj.isLate = true;
          //   } else {
          //     attendanceObj.isLate = false;
          //   }
          // }
          // }
        }

        const newAttendance = await Attendance.create(attendanceObj);
        return res.status(200).json({ status: 200, data: newAttendance });
      } else {
        // Handling logout case
        const currentDate = moment().format("YYYY-MM-DD");

        const attendance = await Attendance.findOne({
          where: {
            userId: user?.userId,
            loginTime: {
              [Op.gte]: currentDate,
              [Op.lt]: moment(currentDate).add(1, "days").toDate(),
            },
            companyId: req?.user?.companyId,
          },
          order: [["createdAt", "DESC"]],
        });

        if (attendance) {
          attendance.logoutTime = new Date();
          attendance.save();
        }

        return res.status(200).json({ status: 200, data: attendance });
      }
    }
  } catch (error) {
    console.error("Error create punchIn punchOut entry:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.addLunchBreakEntry = async (req, res) => {
  try {
    const user = req?.user;
    const status = req?.params?.status;
    if (!user?.isAdmin) {
      let attendanceObj = {};
      attendanceObj.userId = user.userId;
      attendanceObj.lunchInTime = new Date();
      attendanceObj.createdBy = attendanceObj.updatedBy = user?.userId;
      attendanceObj.companyId = req?.user?.companyId;

      if (status === "login") {
        const newAttendance = await Attendance.create(attendanceObj);
        return res.status(200).json({ status: 200, data: newAttendance });
      } else {
        const currentDate = moment().format("YYYY-MM-DD");

        const attendance = await Attendance.findOne({
          where: {
            userId: user?.userId,
            lunchInTime: {
              [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
              [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
            },
          },
          order: [["createdAt", "DESC"]],
        });
        if (attendance) {
          attendance.lunchOutTime = new Date();
          attendance.save();
        }
        return res.status(200).json({ status: 200, data: attendance });
      }
    }
  } catch (error) {
    console.error("Error create lunchInTime lunchOutTime entry:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.checkButton = async (req, res) => {
  try {
    const user = req?.user;

    if (!user?.isAdmin) {
      const currentDate = moment().startOf("day").toDate();
      const nextDate = moment(currentDate).add(1, "days").toDate();

      const attendanceRecords = await Attendance.findAll({
        where: {
          userId: user?.userId,
          createdAt: {
            [Op.gte]: currentDate,
            [Op.lt]: nextDate,
          },
          companyId: req?.user?.companyId,
        },
        order: [["createdAt", "DESC"]],
      });

      let data = {
        punchButton: true,
        breakButton: true,
        disableBreakButton: false,
      };

      if (attendanceRecords.length > 0) {
        const lastRecord = attendanceRecords[0];
        const secondLastRecord = attendanceRecords[1];
        // Punch button logic
        if (lastRecord.loginTime && !lastRecord.logoutTime) {
          data.punchButton = false;
        } else if (lastRecord.loginTime && lastRecord.logoutTime) {
          data.punchButton = true;
        } else if (secondLastRecord.loginTime && !secondLastRecord.logoutTime) {
          data.punchButton = false;
        }

        // Break button logic
        let lunchInToday = false;
        let lunchOutToday = false;

        for (let record of attendanceRecords) {
          if (record.lunchInTime) {
            lunchInToday = true;
          }
          if (record.lunchOutTime) {
            lunchOutToday = true;
          }
        }

        if (!lunchInToday) {
          data.breakButton = true;
        } else if (lunchInToday && !lunchOutToday) {
          data.breakButton = false;
        } else if (lunchInToday && lunchOutToday) {
          data.breakButton = false;
          data.disableBreakButton = true;
        }
      }

      return res.status(200).json({ status: 200, data: data });
    }
  } catch (error) {
    console.error("Error get buttons:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
