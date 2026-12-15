const { Sequelize, Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const {
  PerformanceEvolution,
  User,
  PerformanceEvolutionEntry,
  Team,
  PerformanceMaster,
  Company,
  EmployeeSalaryPackage,
  EmployeeWorkDetail,
  Attendance,
} = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");
const { calculateEmployeeLeave, calculateEmployeePaidLeave } = require("../../common/salaryCron");
const { getTotalDaysInMonth, getTotalNonWorkingDaysInMonth, getTotalHolidaysInMonth, getWorkingYearDate } = require("../../common/common");
const moment = require("moment/moment");

module.exports.getPerformanceEvolutions = async (req, res) => {
  try {
    const { page, pageSize, month, year, teamId, userId } = req.query;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (year) query["year"] = year;
    if (teamId) query["teamId"] = teamId;
    if (userId) query["userId"] = userId;

    const monthsArray = month ? month.split(",") : new Date().toLocaleString("default", { month: "short" });

    if (monthsArray.length > 0) {
      query["month"] = { [Op.in]: monthsArray };
    }

    const includeArray = [
      {
        model: User,
        as: "userDetail",
        attributes: ["userId", "firstName", "lastName"],
      },
      {
        model: Team,
        as: "teamDetail",
        attributes: ["teamId", "name"],
      },
      // {
      //   model: PerformanceEvolutionEntry,
      //   as: "performanceEvolutionEntries",
      // },
    ];

    // Dynamically add where clause if the user is not an admin

    if (!req?.user?.isAdmin) {
      includeArray[1].where = { teamLeadId: req?.user?.userId };
    }

    const replacements = { months: monthsArray };

    const performanceEvolutions = await PerformanceEvolution.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      attributes: [
        "performanceEvolutionId",
        "userId",
        "isSubmit",
        "year",
        "teamId",
        // [
        //   Sequelize.literal(`
        //   (
        //     SELECT AVG(pee.targetMonthlyOutput)
        //     FROM PerformanceEvolutionEntries pee
        //     JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
        //     WHERE pe.userId = PerformanceEvolution.userId
        //     AND pe.teamId = PerformanceEvolution.teamId
        //     AND pe.month IN (:months)
        //   )
        // `),
        //   "targetMonthlyOutput",
        // ],
        // [
        //   Sequelize.literal(`
        //   (
        //     SELECT AVG(pee.measurementTechnique )
        //     FROM PerformanceEvolutionEntries AS pee
        //     JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
        //     WHERE pe.userId = PerformanceEvolution.userId
        //     AND pe.teamId = PerformanceEvolution.teamId
        //     AND pe.month IN (:months)
        //   )
        // `),
        //   "averageMeasurementTechnique",
        // ],
        // [
        //   Sequelize.literal(`
        //   (
        //     SELECT AVG(pee.kpi )
        //     FROM PerformanceEvolutionEntries AS pee
        //     JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
        //     WHERE pe.userId = PerformanceEvolution.userId
        //     AND pe.teamId = PerformanceEvolution.teamId
        //     AND pe.month IN (:months)
        //   )
        // `),
        //   "averageKpi",
        // ],
        [
          Sequelize.literal(`
            (
              SELECT SUM(pee.targetMonthlyOutput )
              FROM PerformanceEvolutionEntries AS pee
              JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
              WHERE pe.userId = PerformanceEvolution.userId
              AND pee.status = true
              AND pe.status = true
              AND pe.teamId = PerformanceEvolution.teamId
              AND pe.month IN (:months)
            )
          `),
          "totalTargetMonthlyOutput",
        ],
        [
          Sequelize.literal(`
            (
              SELECT SUM(pee.measurementTechnique )
              FROM PerformanceEvolutionEntries AS pee
              JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
              WHERE pe.userId = PerformanceEvolution.userId
              AND pee.status = true
              AND pe.status = true
              AND pe.teamId = PerformanceEvolution.teamId
              AND pe.month IN (:months)
            )
          `),
          "totalMeasurementTechnique",
        ],
        [
          Sequelize.literal(`
            (
              SELECT SUM(pee.kpi )
              FROM PerformanceEvolutionEntries AS pee
              JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
              WHERE pe.userId = PerformanceEvolution.userId
              AND pee.status = true
              AND pe.status = true
              AND pe.teamId = PerformanceEvolution.teamId
              AND pe.month IN (:months)
            )
          `),
          "totalKpi",
        ],
        [
          Sequelize.literal(`
              (
                SELECT GROUP_CONCAT(DISTINCT pe.month ORDER BY FIELD(pe.month, :months))
                FROM PerformanceEvolutionEntries AS pee
                JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
                WHERE pe.userId = PerformanceEvolution.userId
                AND pee.status = true
                AND pe.status = true
                AND pe.teamId = PerformanceEvolution.teamId
                AND pe.month IN (:months)
              )
            `),
          "totalMonths",
        ],
      ],
      include: includeArray,
      group: ["userId", "teamId"], // Adjust grouping based on your needs
      order: [["performanceEvolutionId", "DESC"]],
      replacements: replacements,
    });

    return res.status(200).json({
      status: 200,
      page,
      pageSize,
      data: performanceEvolutions?.rows,
      count: performanceEvolutions?.count,
      month: month,
    });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.viewPerformanceEvolution = async (req, res) => {
  try {
    const { month, year, teamId, userId } = req.query;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (year) query["year"] = year;
    if (teamId) query["teamId"] = teamId;
    if (userId) query["userId"] = userId;

    const monthsArray = month ? month.split(",") : ["aug"];

    if (monthsArray.length > 0) {
      query["month"] = { [Op.in]: monthsArray };
    }

    let performanceEvolution = await PerformanceEvolution.findAll({
      where: query,
      include: [
        {
          model: Team,
          as: "teamDetail",
          attributes: ["teamId", "name"],
        },
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: PerformanceEvolutionEntry,
          as: "performanceEvolutionEntries",
          where: { status: true },
          include: [
            {
              model: PerformanceEvolution,
              as: "PerformanceEvolutionDetail",
              attributes: ["month", "performanceEvolutionId"],
            },
          ],
        },
      ],
    });

    const allPerformanceEvolutionEntries = performanceEvolution.flatMap((pe) => pe.performanceEvolutionEntries);

    let result = performanceEvolution[0].toJSON();

    delete result.performanceEvolutionEntries;
    result.allPerformanceEvolutionEntries = allPerformanceEvolutionEntries;

    return res.status(200).send({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.error("Error view performanceEvolution:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getYears = async (req, res) => {
  try {
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    let years = await PerformanceEvolution.findAll({
      where: query,
      attributes: [[Sequelize.fn("DISTINCT", Sequelize.col("year")), "year"]],
      order: [["year", "ASC"]],
      raw: true, // Ensure we get plain objects instead of Sequelize instances
    });

    const currentYear = new Date().getFullYear()?.toString();

    if (!years || years.length === 0) {
      years = [{ year: currentYear }];
    } else {
      let yearList = years.map((y) => y.year);
      if (!yearList.includes(currentYear)) {
        years.push({ year: currentYear });
      }
    }

    return res.status(200).send({
      status: 200,
      data: years,
    });
  } catch (error) {
    console.error("Error get years:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getPerformanceEvolutionsByEmp = async (req, res) => {
  try {
    const { page, pageSize, month, year } = req.query;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
      userId: req?.user?.userId,
    };

    if (year) query["year"] = year;
    const monthsArray = month ? month.split(",") : ["aug"];

    if (monthsArray.length > 0) {
      query["month"] = { [Op.in]: monthsArray };
    }

    const performanceEvolutions = await PerformanceEvolution.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      attributes: [
        "performanceEvolutionId",
        "userId",
        "isSubmit",
        "year",
        "teamId",
        [
          Sequelize.literal(`
          (
            SELECT AVG(pee.targetMonthlyOutput)
            FROM PerformanceEvolutionEntries pee
            JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
            WHERE pe.userId = PerformanceEvolution.userId
            AND pe.month IN (:months)
          )
        `),
          "targetMonthlyOutput",
        ],
        [
          Sequelize.literal(`
          (
            SELECT AVG(pee.measurementTechnique )
            FROM PerformanceEvolutionEntries AS pee
            JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
            WHERE pe.userId = PerformanceEvolution.userId
            AND pe.month IN (:months)
          )
        `),
          "averageMeasurementTechnique",
        ],
        [
          Sequelize.literal(`
          (
            SELECT SUM(pee.kpi )
            FROM PerformanceEvolutionEntries AS pee
            JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
            WHERE pe.userId = PerformanceEvolution.userId
            AND pe.month IN (:months)
          )
        `),
          "totalKpi",
        ],
        [
          Sequelize.literal(`
            (
              SELECT GROUP_CONCAT(DISTINCT pe.month ORDER BY FIELD(pe.month, :months))
              FROM PerformanceEvolutionEntries AS pee
              JOIN PerformanceEvolutions pe ON pe.performanceEvolutionId = pee.performanceEvolutionId
              WHERE pe.userId = PerformanceEvolution.userId
              AND pe.month IN (:months)
            )
          `),
          "totalMonths",
        ],
      ],
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [["performanceEvolutionId", "DESC"]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...performanceEvolutions?.rows],
      count: performanceEvolutions?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getPerformanceEvolution = async (req, res) => {
  try {
    const performanceEvolutionId = req.params.id;
    const performanceEvolution = await PerformanceEvolution.findOne({
      where: {
        performanceEvolutionId: performanceEvolutionId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: Team,
          as: "teamDetail",
          attributes: ["teamId", "name"],
        },
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: PerformanceEvolutionEntry,
          as: "performanceEvolutionEntries",
        },
      ],
    });

    if (performanceEvolution === null) {
      return res.status(404).send({
        status: 404,
        error: "PerformanceEvolution not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: performanceEvolution,
      });
    }
  } catch (error) {
    console.error("Error get performanceEvolution:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createPerformanceEvolution = async (req, res) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const company = await Company.findByPk(req?.user?.companyId);
    const performanceEvolution = await PerformanceEvolution.findOne({
      where: {
        teamId: data?.teamId,
        userId: data?.userId,
        month: data?.month,
        year: data?.year,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (performanceEvolution) {
      return res.status(409).json({ error: "PerformanceEvolution already exists" });
    }

    const newData = await PerformanceEvolution.create(data);

    await this.createPerformanceEvolutionEntry(newData?.performanceEvolutionId, req);

    const calKRA = await PerformanceMaster.findAll({
      where: {
        role: "calculation",
        companyId: req?.user?.companyId,
        status: true,
      },
    });

    for (let val of calKRA) {
      val = val?.dataValues;
      if (val.kra === "Leave & Attendance") {
        if (val.kpi > 0) {
          const paidLeaveCal = await this.calculateLeaveForPerformanceEvolution(company, data?.userId, moment(data?.month, "MMM").startOf("month").format("YYYY-MM-DD"));

          const totalUnpaidLeaveDays = paidLeaveCal.unpaidLeaveDays;
          const finalLeavePercentage = val.kpi - totalUnpaidLeaveDays * 0.25;

          val.createdBy = val.updatedBy = req?.user?.userId;
          val.companyId = req?.user?.companyId;
          val.performanceEvolutionId = newData?.performanceEvolutionId;
          val.targetMonthlyOutput = finalLeavePercentage >= 0 ? finalLeavePercentage : 0;
          val.measurementTechnique = finalLeavePercentage >= 0 ? finalLeavePercentage : 0;

          const result = await PerformanceEvolutionEntry.create(val);
        }
      }
      if (val.kra === "Punctuality") {
        if (val.kpi > 0) {
          const selectedMonthYear = moment(`${data?.month} ${data?.year}`, "MMM YYYY").startOf("month").format("YYYY-MM-DD");

          const punctualityCal = await this.calculatePunctualityForPerformanceEvolution(company, data?.userId, selectedMonthYear);
          if (punctualityCal) {
            let finalPunctualityPercentage = val.kpi;
            if (punctualityCal?.lateMarksCount > punctualityCal?.monthlyLateMarkAllow) {
              let totalAttandanceLateMarkCount = punctualityCal?.lateMarksCount - punctualityCal?.monthlyLateMarkAllow;
              finalPunctualityPercentage = val.kpi - totalAttandanceLateMarkCount * 0.1;
            }

            val.createdBy = val.updatedBy = req?.user?.userId;
            val.companyId = req?.user?.companyId;
            val.performanceEvolutionId = newData?.performanceEvolutionId;
            val.targetMonthlyOutput = finalPunctualityPercentage >= 0 ? finalPunctualityPercentage : 0;
            val.measurementTechnique = finalPunctualityPercentage >= 0 ? finalPunctualityPercentage : 0;

            const result = await PerformanceEvolutionEntry.create(val);
          }
        }
      }
    }

    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating PerformanceEvolution:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.calculatePunctualityForPerformanceEvolution = async (company, userId, selectedMonth) => {
  const user = await User.findOne({
    where: { companyId: company?.companyId, userId: userId },
    isAdmin: false,
    include: [
      {
        model: EmployeeWorkDetail,
        as: "employeeWorkDetails",
        attributes: ["workingHr", "graceTime", "isLateMark", "monthlyLateMarkAllow", "shiftStartTime", "isShiftEndNextDay"],
      },
    ],
  });
  if (user?.employeeWorkDetails) {
    const employeeWorkDetail = user?.employeeWorkDetails;
    const { isLateMark, monthlyLateMarkAllow, workingHr, graceTime, isShiftEndNextDay } = employeeWorkDetail;
    if (isLateMark) {
      // Check if monthly late marks exceed the allowed limit
      const lateMarksCount = await Attendance.count({
        where: {
          userId: user.userId,
          isLate: true, // Assuming status true means marked as late
          loginTime: {
            [Op.gte]: moment(selectedMonth).startOf("month").toDate(),
            [Op.lte]: moment(selectedMonth).endOf("month").toDate(),
          },
        },
      });
      return { lateMarksCount, monthlyLateMarkAllow };
    }
    return null;
  }
};

module.exports.createPerformanceEvolutionEntry = async (performanceEvolutionId, req) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data" });
    }

    for (let val of req?.body?.performanceEvolutionArr) {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = req?.user?.companyId;
      val.performanceEvolutionId = performanceEvolutionId;
      const newData = await PerformanceEvolutionEntry.create(val);
    }

    return;
  } catch (error) {
    return error;
  }
};

module.exports.calculateLeaveForPerformanceEvolution = async (company, userId, selectedMonth) => {
  try {
    selectedMonth = moment(selectedMonth);
    const year = moment(selectedMonth).year();

    const endOfMonth = selectedMonth.clone().endOf("month");

    const totalNonWorkingDays = await getTotalNonWorkingDaysInMonth(company?.companyId, selectedMonth);
    const totalHolidays = await getTotalHolidaysInMonth(company?.companyId, selectedMonth);

    const usersSalaryPackage = await EmployeeSalaryPackage.findOne({
      where: { companyId: company?.companyId, userId: userId, status: true },
    });

    let { startDate } = usersSalaryPackage?.dataValues;
    const totalMonthDays = await getTotalDaysInMonth(selectedMonth);

    let workingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;

    let companyWorkingDays = totalMonthDays - totalNonWorkingDays.length - totalHolidays.length;

    // If startDate is provided, calculate the working days from the start date to the end of last month
    if (startDate) {
      let start = moment(startDate);

      // Ensure startDate is within the last month
      if (start.isBefore(selectedMonth.startOf("month"))) {
        startDate = selectedMonth.startOf("month");
        start = moment(startDate);
      }

      const daysFromStartDate = endOfMonth.diff(start, "days") + 1;

      // Filter non-working days and holidays that fall between startDate and endOfMonth
      const filteredNonWorkingDays = totalNonWorkingDays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));

      const filteredHolidays = totalHolidays.filter((day) => moment(day.date).isBetween(start, endOfMonth, null, "[]"));

      workingDays = daysFromStartDate - filteredNonWorkingDays.length - filteredHolidays.length;

      if (workingDays > companyWorkingDays) {
        workingDays = companyWorkingDays;
      }
    }

    let leaveStartDate = moment(startDate).format("YYYY-MM-DD");
    let leaveEndDate = moment(endOfMonth).format("YYYY-MM-DD");

    let salaryDate = moment(startDate).format("YYYY-MM-DD") || selectedMonth.startOf("month").format("YYYY-MM-DD");

    if (company?.leavePolicy === "yearly") {
      let result = await getWorkingYearDate(moment(startDate).format("YYYY-MM-DD"), company.workingYear);
      leaveStartDate = result.sDate;
      leaveEndDate = result.eDate;
    }

    const leaveCut = await calculateEmployeeLeave(
      leaveStartDate, // calender year,
      leaveEndDate, // calender year,
      company?.companyId,
      userId,
      year,
      company,
      salaryDate,
      companyWorkingDays,
      workingDays,
      selectedMonth // calender)
    );

    const paidLeaveCal = await calculateEmployeePaidLeave(leaveCut, company);
    return paidLeaveCal;
  } catch (e) {
    console.log("Error in calculate employee leave for performance evolution : ", e);
  }
};
module.exports.updatePerformanceEvolutionEntry = async (req, res) => {
  const performanceEvolutionId = req?.params?.id;
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data" });
    }

    if (data?.isSubmit?.toString() === "true") {
      const updatedData = await PerformanceEvolution.update(
        { isSubmit: true, updatedBy: req?.user?.userId },
        {
          where: {
            performanceEvolutionId: performanceEvolutionId,
          },
        }
      );
    }

    for (let val of req?.body?.performanceEvolutionArr) {
      val.updatedBy = req?.user?.userId;

      const updated = await PerformanceEvolutionEntry.update(val, {
        where: {
          performanceEvolutionId: performanceEvolutionId,
          performanceEvolutionEntryId: val.performanceEvolutionEntryId,
        },
      });
    }
    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error update PerformanceEvolution Entry:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deletePerformanceEvolution = async (req, res) => {
  const performanceEvolutionId = req?.params?.id;
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data" });
    }

    const updatedData = await PerformanceEvolution.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          performanceEvolutionId: performanceEvolutionId,
        },
      }
    );

    const updated = await PerformanceEvolutionEntry.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          performanceEvolutionId: performanceEvolutionId,
        },
      }
    );

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error delete PerformanceEvolution Entry:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
