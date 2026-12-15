const { paginate } = require("../../common/pagination");
const moment = require("moment/moment");
const { EmployeeDSR, User, Company, Project, Leave, Attendance, EmployeeWorkDetail } = require("../../config/database");
const { Op, literal, Sequelize, fn, col } = require("sequelize");
const { calculateEmployeeDSR } = require("../../common/calculateEmployeeDSR");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getEmployeeDSRs = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "employeeDSRId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const authUser = req?.user;

    let query = {
      status: true,
      companyId: authUser?.companyId,
      userId: authUser.userId,
    };

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["date"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (fromDate && toDate) {
      query["date"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const employeeDSRs = await EmployeeDSR.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "userId"],
        },
        {
          model: Company,
          as: "company",
          attributes: ["name", "companyId", "dsrTime"],
        },
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name", "projectId"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...employeeDSRs?.rows],
      count: employeeDSRs?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmployeeDSRReport = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;

    const authUser = req?.user;

    const userId = req?.query?.userId;
    const fromDate = req?.query?.fromDate || new Date();
    const toDate = req?.query?.toDate || new Date();

    const timezone = req?.user?.companyDetail?.timeZone;

    let query = {
      // status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };

    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (!authUser?.isAdmin) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    if (fromDate && toDate) {
      subQuery["date"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    subQuery["date"] = {
      [Op.gte]: fromDate, // Greater than or equal to selected date
      [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
    };

    let result = await User.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: EmployeeDSR,
          where: subQuery,
          as: "dsrData",
          required: false,
          include: [
            {
              model: User,
              as: "userDetail",
              attributes: ["firstName", "lastName", "userId"],
            },
            {
              model: Company,
              as: "company",
              attributes: ["name", "companyId", "dsrTime"],
            },
            {
              model: Project,
              as: "projectDetail",
              attributes: ["name", "projectId"],
            },
          ],
        },
      ],
    });

    let resultFinal = [];

    if (result?.rows?.length) {
      for (let usr of result.rows) {
        usr = usr.toJSON();
        const dsrData = calculateEmployeeDSR(usr.dsrData, timezone);
        usr.dsrData = dsrData.dsrDetails;
        usr.dailyDSRHours = dsrData.dailyDSRHours;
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

module.exports.getEmployeeDSRReportExport = async (req, res) => {
  try {
    const authUser = req?.user;

    const userId = req?.query?.userId;
    const fromDate = req?.query?.fromDate || new Date();
    const toDate = req?.query?.toDate || new Date();

    const timezone = req?.user?.companyDetail?.timeZone;

    let query = {
      // status: true,
      companyId: req?.user?.companyId,
    };

    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (!authUser?.isAdmin) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.query?.userId;
    }

    if (fromDate && toDate) {
      subQuery["date"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    subQuery["date"] = {
      [Op.gte]: fromDate, // Greater than or equal to selected date
      [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
    };

    let result = await User.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: EmployeeDSR,
          where: subQuery,
          as: "dsrData",
          required: false,
          include: [
            {
              model: User,
              as: "userDetail",
              attributes: ["firstName", "lastName", "userId"],
            },
            {
              model: Company,
              as: "company",
              attributes: ["name", "companyId", "dsrTime"],
            },
            {
              model: Project,
              as: "projectDetail",
              attributes: ["name", "projectId"],
            },
          ],
        },
      ],
    });

    let resultFinal = [];

    if (result?.length) {
      for (let usr of result) {
        usr = usr.toJSON();
        const dsrData = calculateEmployeeDSR(usr.dsrData, timezone);
        usr.dsrData = dsrData.dsrDetails;
        usr.dailyDSRHours = dsrData.dailyDSRHours;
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

module.exports.getDeficiencyReport = async (req, res) => {
  try {
    const page = req.body.page;
    const pageSize = req.body.pageSize;

    const userId = req?.body?.userId;
    const fromDate = req?.body?.fromDate;
    const toDate = req?.body?.toDate;
    const authUser = req?.user;

    let query = {
      // status: true,
      companyId: req?.user?.companyId,
      isAdmin: false,
    };

    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
      [Op.or]: [{ isDSRLeave: true }, { isAttendanceLeave: true }],
    };

    if (!authUser?.isAdmin) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.body?.userId;
    }

    let date = new Date();
    if (req?.body?.date) {
      date = new Date(req?.body?.date);
    }
    const startOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const startOfNextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);

    subQuery["fromDate"] = {
      [Op.gte]: startOfMonth,
      [Op.lt]: startOfNextMonth,
    };

    if (fromDate && toDate) {
      subQuery["fromDate"] = {
        [Op.gte]: fromDate,
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"),
      };
    }

    const result = await User.findAndCountAll({
      distinct: true,
      attributes: ["userId", "companyId", "firstName", "lastName"],
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: EmployeeWorkDetail,
          as: "employeeWorkDetails",
          attributes: ["breakHr", "workingHr", "shiftStartTime"],
        },
        {
          model: Leave,
          as: "leaveData",
          where: subQuery,
          attributes: ["leaveId", "fromDate", "toDate", "userId", "isDSRLeave", "isAttendanceLeave"],
          include: [
            {
              model: Attendance,
              as: "attendanceDetail",
              required: false,
              attributes: [
                "loginTime",
                "lunchInTime",
                "lunchOutTime",
                "logoutTime",
                [literal(`SEC_TO_TIME(TIMESTAMPDIFF(SECOND, loginTime, logoutTime))`), "totalWorkingHours"],
                [literal(`SEC_TO_TIME(TIMESTAMPDIFF(SECOND, lunchInTime, lunchOutTime))`), "lunchBreak"],
              ],
              where: {
                [Op.or]: [
                  Sequelize.where(fn("DATE", col("leaveData.attendanceDetail.loginTime")), fn("DATE", col("leaveData.fromDate"))),
                  Sequelize.where(fn("DATE", col("leaveData.attendanceDetail.lunchInTime")), fn("DATE", col("leaveData.fromDate"))),
                ],
              },
            },
            {
              model: EmployeeDSR,
              as: "dsrDetail",
              required: false,
              where: {
                [Op.and]: [Sequelize.where(fn("DATE", col("leaveData.dsrDetail.date")), fn("DATE", col("leaveData.fromDate")))],
              },
            },
          ],
        },
      ],
    });

    const timezone = req?.user?.companyDetail?.timeZone;
    let finalResult = [];

    if (result?.rows?.length) {
      for (let user of result?.rows) {
        user = user.toJSON();

        if (user?.leaveData?.length) {
          let formattedLeaves = [];

          for (let leave of user?.leaveData) {
            let attendanceDetail = [];
            leave?.attendanceDetail?.map((detail) => {
              const loginTime = detail.loginTime ? moment(detail.loginTime).tz(timezone).format("hh:mm A") : null;
              const lunchInTime = detail.lunchInTime ? moment(detail.lunchInTime).tz(timezone).format("hh:mm A") : null;
              const lunchOutTime = detail.lunchOutTime ? moment(detail.lunchOutTime).tz(timezone).format("hh:mm A") : null;
              const logoutTime = detail.logoutTime ? moment(detail.logoutTime).tz(timezone).format("hh:mm A") : null;
              const lunchBreak = detail.lunchBreak
                ? moment(detail.lunchBreak, "HH:mm:ss").format("HH:mm") // Removes seconds
                : null;

              attendanceDetail.push({
                ...detail,
                loginTime,
                lunchInTime,
                lunchOutTime,
                logoutTime,
                lunchBreak,
              });
            });

            // Check if any object has a lunchBreak
            const hasLunchBreak = attendanceDetail.some((att) => att.lunchBreak !== null && att.lunchBreak !== undefined);

            if (!hasLunchBreak) {
              const defaultBreakHr = user?.employeeWorkDetails?.breakHr ? "-" + moment(user?.employeeWorkDetails?.breakHr, "HH:mm:ss").format("HH:mm") : "-"; // Ensures breakHr is in HH:mm format

              if (attendanceDetail.length > 0) {
                attendanceDetail[0].lunchBreak = defaultBreakHr;
              }
            }

            leave.attendanceDetail = attendanceDetail;
            formattedLeaves.push(leave);
          }
          user.leaveData = formattedLeaves;
        }
        finalResult.push(user);
      }
    }

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: finalResult,
      count: result?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getDeficiencyReportExport = async (req, res) => {
  try {
    const userId = req?.body?.userId;
    const fromDate = req?.body?.fromDate || new Date();
    const toDate = req?.body?.toDate || new Date();

    const authUser = req?.user;

    let query = {
      // status: true,
      companyId: req?.user?.companyId,
    };

    let subQuery = {
      status: true,
      companyId: req?.user?.companyId,
      [Op.or]: [{ isDSRLeave: true }, { isAttendanceLeave: true }],
    };

    if (!authUser?.isAdmin) {
      query["userId"] = authUser.userId;
    } else if (userId) {
      query["userId"] = req?.body?.userId;
    }

    let date = new Date();

    if (req?.body?.date) {
      date = new Date(req?.body?.date);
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

    const result = await User.findAll({
      distinct: true,
      attributes: ["userId", "companyId", "firstName", "lastName"],

      where: query, // Main query conditions
      include: [
        {
          model: EmployeeWorkDetail,
          as: "employeeWorkDetails",
          attributes: ["breakHr", "workingHr", "shiftStartTime"],
        },
        {
          model: Leave,
          as: "leaveData",
          where: subQuery,
          attributes: ["leaveId", "fromDate", "toDate", "userId", "isDSRLeave", "isAttendanceLeave"],
          include: [
            {
              model: Attendance,
              as: "attendanceDetail",
              required: false,
              attributes: [
                "loginTime",
                "lunchInTime",
                "lunchOutTime",
                "logoutTime",
                [literal(`SEC_TO_TIME(TIMESTAMPDIFF(SECOND, loginTime, logoutTime))`), "totalWorkingHours"],
                [literal(`SEC_TO_TIME(TIMESTAMPDIFF(SECOND, lunchInTime, lunchOutTime))`), "lunchBreak"],
              ],
              where: {
                [Op.or]: [
                  Sequelize.where(fn("DATE", col("leaveData.attendanceDetail.loginTime")), fn("DATE", col("leaveData.fromDate"))),
                  Sequelize.where(fn("DATE", col("leaveData.attendanceDetail.lunchInTime")), fn("DATE", col("leaveData.fromDate"))),
                ],
              },
            },
            {
              model: EmployeeDSR,
              as: "dsrDetail",
              required: false,

              where: {
                [Op.and]: [Sequelize.where(fn("DATE", col("leaveData.dsrDetail.date")), fn("DATE", col("leaveData.fromDate")))],
              },
            },
          ],
        },
      ],
      // logging: console.log, // Enables logging of the generated SQL query
    });

    // Set the company's time zone
    const timezone = req?.user?.companyDetail?.timeZone;

    let finalResult = [];

    if (result?.length) {
      for (let user of result) {
        user = user.toJSON();
        if (user?.leaveData?.length) {
          let formattedLeaves = [];

          for (let leave of user?.leaveData) {
            let attendanceDetail = [];
            leave?.attendanceDetail?.map((detail) => {
              const loginTime = detail.loginTime ? moment(detail.loginTime).tz(timezone).format("hh:mm A") : null;
              const lunchInTime = detail.lunchInTime ? moment(detail.lunchInTime).tz(timezone).format("hh:mm A") : null;
              const lunchOutTime = detail.lunchOutTime ? moment(detail.lunchOutTime).tz(timezone).format("hh:mm A") : null;
              const logoutTime = detail.logoutTime ? moment(detail.logoutTime).tz(timezone).format("hh:mm A") : null;
              const lunchBreak = detail.lunchBreak
                ? moment(detail.lunchBreak, "HH:mm:ss").format("HH:mm") // Removes seconds
                : null;
              attendanceDetail.push({
                ...detail,
                loginTime,
                lunchInTime,
                lunchOutTime,
                logoutTime,
                lunchBreak,
              });
            });
            // Check if any object has a lunchBreak
            const hasLunchBreak = attendanceDetail.some((att) => att.lunchBreak !== null && att.lunchBreak !== undefined);

            if (!hasLunchBreak) {
              const defaultBreakHr = user?.employeeWorkDetails?.breakHr ? "-" + moment(user?.employeeWorkDetails?.breakHr, "HH:mm:ss").format("HH:mm") : "-"; // Ensures breakHr is in HH:mm format

              if (attendanceDetail.length > 0) {
                attendanceDetail[0].lunchBreak = defaultBreakHr;
              }
            }
            leave.attendanceDetail = attendanceDetail;
            formattedLeaves.push(leave);
          }
          user.leaveData = formattedLeaves;
        }
        finalResult.push(user);
      }
    }

    return res.status(200).json({
      status: 200,
      data: finalResult,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.createEmployeeDSR = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const newEmployeeDSR = await EmployeeDSR.create(data);

    return res.status(200).json({ status: 200, data: newEmployeeDSR });
  } catch (error) {
    console.error("Error creating employee dsr:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createMultipleEmployeeDSR = async (req, res) => {
  try {
    let data = req.body.createData;
    if (!req?.body) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    if (data?.length) {
      data = data?.map((d) => {
        d["createdBy"] = req?.user?.userId;
        d["updatedBy"] = req?.user?.userId;
        d["companyId"] = req?.user?.companyId;
        return d;
      });
      const newEmployeeDSRs = await EmployeeDSR.bulkCreate(data);
      return res.status(200).json({ status: 200, data: newEmployeeDSRs });
    }

    if (req?.body?.updateData?.length) {
      const updatedData = await this.updateMultipleEmployeeDSR(req?.body?.updateData, req);
      return res.status(200).json({ status: 200, data: updatedData });
    }

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error creating multiple employee dsr:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateMultipleEmployeeDSR = async (updateData, req) => {
  try {
    let updateDSR;
    for (let uData of updateData) {
      uData.updatedBy = req?.user?.userId;
      updateDSR = await EmployeeDSR.update(uData, {
        where: { employeeDSRId: uData?.employeeDSRId },
      });
    }
    return updateDSR;
  } catch (error) {
    console.error("Error updating multiple employee dsr:", error);
    let newErr = addErrorHandling(req, error);
  }
};

module.exports.updateEmployeeDSR = async (req, res) => {
  const employeeDSRId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required input" });
    }

    const employeeDSR = await EmployeeDSR.findByPk(employeeDSRId);
    if (!employeeDSR) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedEmployeeDSR = await EmployeeDSR.update(data, {
      where: {
        employeeDSRId: employeeDSRId,
      },
    }).then(() => {
      return EmployeeDSR.findByPk(employeeDSRId);
    });
    return res.status(200).json({ status: 200, data: updatedEmployeeDSR });
  } catch (error) {
    console.error("Error update employee DSR:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteEmployeeDSR = async (req, res) => {
  const employeeDSRId = req.params.id;
  try {
    const empDSR = await EmployeeDSR.findByPk(employeeDSRId);
    if (!empDSR) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const updatedDSR = await EmployeeDSR.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeDSRId: employeeDSRId,
        },
      }
    ).then(() => {
      return EmployeeDSR.findByPk(employeeDSRId);
    });
    return res.status(200).json({ status: 200, data: updatedDSR });
  } catch (error) {
    console.error("Error delete Employee DSR:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
