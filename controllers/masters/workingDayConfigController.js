const moment = require("moment");
const { paginate } = require("../../common/pagination");
const { WorkingDayConfig, NonWorkingDay, Company } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");
const { Op } = require("sequelize");

module.exports.createWorkingDayConfig = async (req, res) => {
  try {
    let data = req.body.data;
    const startDate = moment().format("YYYY-MM-DD"); // Use current date
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    data = data?.map((d) => {
      d["createdBy"] = req?.user?.userId;
      d["updatedBy"] = req?.user?.userId;
      d["companyId"] = req?.user?.companyId;
      return d;
    });

    const newWorkingDayConfig = await WorkingDayConfig.bulkCreate(data);

    // const newWorkingDayConfig = await WorkingDayConfig.findAll({
    //   where: { companyId: 1 },
    // });
    const result = await this.generateNonWorkingDays(newWorkingDayConfig, startDate, req?.user?.companyId);
    const addedNonWorkingDays = await this.createNonworkingDays(req, result);

    return res.status(200).json({ status: 200, data: newWorkingDayConfig });
  } catch (error) {
    console.error("Error creating Working Day Config:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Generate non-working days for the next 2 years
module.exports.generateNonWorkingDays = async (config, startDate, companyId) => {
  const nonWorkingDays = []; // Use Set to prevent duplicates
  // Ensure startDate is a moment object
  startDate = moment(startDate);
  const companyDetail = await Company.findOne({
    where: { companyId: companyId },
  });
  const workingYear = companyDetail?.workingYear;
  let endDate = moment(startDate).add(2, "years");
  const currentYear = startDate.year(); // Use startDate to get the current year

  if (workingYear === "calender") {
    // If the working year is a calendar year (Jan - Dec)
    // Set endDate to the next year's December 31
    endDate = moment().endOf("year"); // End of the current year
    const nextYearEnd = moment().add(1, "year").endOf("year"); // End of the next year

    // Set final end date as December 31 of next year
    // if (startDate.isAfter(endDate)) {
    endDate = nextYearEnd;
    // }
  }
  if (workingYear === "accounting") {
    // If the working year is an accounting year (April 1 - March 31)
    const march31CurrentYear = moment(`${currentYear}-03-31`);
    const march31NextYear = moment(`${currentYear + 1}-03-31`);
    const march31NextNextYear = moment(`${currentYear + 2}-03-31`);

    // If startDate is before March 31 of the current year
    if (startDate.isBefore(march31CurrentYear)) {
      endDate = march31NextYear; // End date will be March 31 of the next year
    } else {
      endDate = march31NextNextYear; // End date will be March 31 of the year after next
    }
  }
  let currentDate = moment(startDate);

  // Loop from startDate to endDate
  while (currentDate.isBefore(endDate)) {
    const dayOfWeek = currentDate.day(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    const weekOfMonth = Math.ceil(currentDate.date() / 7); // Determine the week of the month

    for (const data of config) {
      const isNonWorkingDay = (() => {
        switch (dayOfWeek) {
          case 0:
            return data.sunday;
          case 1:
            return data.monday;
          case 2:
            return data.tuesday;
          case 3:
            return data.wednesday;
          case 4:
            return data.thursday;
          case 5:
            return data.friday;
          case 6:
            return data.saturday;
          default:
            return false;
        }
      })();

      // Check if the current week is marked non-working
      if (isNonWorkingDay && data[`week${weekOfMonth}`]) {
        const formattedDate = currentDate.format("YYYY-MM-DD");

        if (!nonWorkingDays.includes(formattedDate)) {
          nonWorkingDays.push(formattedDate);
        }
      }
    }

    // Move to the next day
    currentDate.add(1, "days");
  }

  return nonWorkingDays;
};

module.exports.createNonworkingDays = async (req, result) => {
  try {
    result = result?.map((d) => {
      let data = {};

      data["date"] = d;
      data["createdBy"] = req?.user?.userId;
      data["updatedBy"] = req?.user?.userId;
      data["companyId"] = req?.user?.companyId;
      return data;
    });

    const newWorkingDayConfig = await NonWorkingDay.bulkCreate(result);

    return { data: newWorkingDayConfig };
  } catch (error) {
    console.error("Error creating Non Working Day :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllWorkingDayConfig = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "workingDayConfigId";
    const sortOrder = req?.query?.sortOrder || "ASC";
    const allRecords = await WorkingDayConfig.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allRecords });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getNonworkingDaysWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "date";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let date = new Date();
    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    const lastNonWorkingDay = await NonWorkingDay.findOne({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      attributes: ["date"],
      order: [["date", "DESC"]],
    });

    const nonWorkingDays = await NonWorkingDay.findAndCountAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
        date: {
          [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
          [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
        },
      },
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: nonWorkingDays?.rows,
      count: nonWorkingDays?.count,
      lastNonWorkingDay: lastNonWorkingDay,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLastSevenNonworkingDays = async (req, res) => {
  try {
    const todayDate = moment().format("YYYY-MM-DD"); // Today's date
    const sevenDaysAgo = moment().subtract(7, "days").format("YYYY-MM-DD"); // Date 7 days ago

    const nonWorkingDays = await NonWorkingDay.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
        date: {
          [Op.gte]: sevenDaysAgo, // Start from 7 days ago
          [Op.lte]: todayDate, // Up to today
        },
      },
      order: [["date", "DESC"]], // Order by date in descending order
    });

    return res.status(200).json({
      status: 200,
      data: nonWorkingDays,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.regenerateWorkingDayConfig = async (req, res) => {
  try {
    let data = req.body.data;
    const startDate = moment().format("YYYY-MM-DD"); // Use current date
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    await this.removeNonWorkingDays(req);
    data = data?.map((d) => {
      d["createdBy"] = req?.user?.userId;
      d["updatedBy"] = req?.user?.userId;
      d["companyId"] = req?.user?.companyId;
      return d;
    });

    const newWorkingDayConfig = await WorkingDayConfig.bulkCreate(data);

    // const newWorkingDayConfig = await WorkingDayConfig.findAll({
    //   where: { companyId: 1 },
    // });
    const result = await this.generateNonWorkingDays(newWorkingDayConfig, startDate, req?.user?.companyId);
    const addedNonWorkingDays = await this.createNonworkingDays(req, result);

    return res.status(200).json({ status: 200, data: newWorkingDayConfig });
  } catch (error) {
    console.error("Error creating Working Day Config:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.removeNonWorkingDays = async (req) => {
  try {
    const workingDayConfig = await WorkingDayConfig.update(
      { status: false, updatedBy: req?.user?.user }, // Set status to false and update updatedBy field
      {
        where: {
          companyId: req?.user?.companyId,
          status: true,
        },
      }
    );
    const nonWorkingDays = await NonWorkingDay.update(
      { status: false, updatedBy: req?.user?.user }, // Set status to false and update updatedBy field
      {
        where: {
          companyId: req?.user?.companyId,
          date: {
            [Op.gt]: new Date(), // Greater than the current date (future dates)
          },
          status: true,
        },
      }
    );
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
  }
};

module.exports.nonWorkingdayStatusUpdate = async (req, res) => {
  try {
    const nonWorkingDayId = req?.params?.nonWorkingDayId;
    const nonWorkingDayUpdate = await NonWorkingDay.update(
      { status: false, updatedBy: req?.user?.user }, // Set status to false and update updatedBy field
      {
        where: {
          companyId: req?.user?.companyId,
          nonWorkingDayId: nonWorkingDayId,
          status: true,
        },
      }
    );
    return res.status(200).json({ status: 200, data: nonWorkingDayUpdate });
  } catch (error) {
    console.error("Error update non Working Day status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
