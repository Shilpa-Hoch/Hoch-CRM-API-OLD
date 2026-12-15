const { addErrorHandling } = require("../../common/errorHandling");
const moment = require("moment-timezone");
const { User, Company, CompanyBill, sequelize, City, Country } = require("../../config/database");
const { Op } = require("sequelize");

module.exports.dashboardCounts = async (req, res) => {
  try {
    const queryFilter = req?.query?.queryFilter;
    const totalCompany = await Company.count({
      distinct: true,
      where: {
        status: true,
        isActive: true,
      },
    });

    const totalUser = await User.count({
      distinct: true,
      where: {
        status: true,
        isAdmin: false,
      },
    });

    const totalReceivedPaymentCount = await this.getReceivedPaymentsCount(queryFilter);
    const totalOverduePaymentCount = await this.getOverduePaymentsSum(queryFilter);
    const dashboardCount = {
      totalCompany: totalCompany,
      totalUser: totalUser,
      totalReceivedPaymentCount: totalReceivedPaymentCount,
      totalOverduePaymentCount: totalOverduePaymentCount,
    };
    return res.status(200).send({
      status: 200,
      data: dashboardCount,
    });
  } catch (error) {
    console.error("Error in crm manage dashboard count:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getReceivedPaymentsCount = async (filterType = "month") => {
  try {
    // Initialize the date range variables
    let startDate, endDate;

    // Check if the filterType is "month" or "year"
    if (filterType === "month") {
      // Set date range for current month
      startDate = moment().startOf("month").toDate(); // First day of the month
      endDate = moment().endOf("month").toDate(); // Last day of the month
    } else if (filterType === "year") {
      // Set date range for current year
      startDate = moment().startOf("year").toDate(); // First day of the year
      endDate = moment().endOf("year").toDate(); // Last day of the year
    } else {
      throw new Error("Invalid filter type. Please use 'month' or 'year'.");
    }

    // Perform the sum query based on the date range
    const totalPayment = await CompanyBill.sum("payAmount", {
      where: {
        status: true,
        paymentStatus: true, // Only sum for received payments (paymentStatus = true)
        paymentDate: {
          [Op.between]: [startDate, endDate], // Filter payments within the date range
        },
      },
    });
    return totalPayment;
  } catch (error) {
    console.error("Error fetching received payments count:", error);
    throw error;
  }
};

module.exports.getOverduePaymentsSum = async (filterType = "month") => {
  try {
    // Initialize the date range variables
    let startDate, endDate;

    // Check if the filterType is "month" or "year"
    if (filterType === "month") {
      // Set date range for current month
      startDate = moment().startOf("month").toDate(); // First day of the month
      endDate = moment().endOf("month").toDate(); // Last day of the month
    } else if (filterType === "year") {
      // Set date range for current year
      startDate = moment().startOf("year").toDate(); // First day of the year
      endDate = moment().endOf("year").toDate(); // Last day of the year
    } else {
      throw new Error("Invalid filter type. Please use 'month' or 'year'.");
    }

    // Perform the sum query based on the date range
    const totalOverduePayment = await CompanyBill.sum("payAmount", {
      where: {
        status: true,
        paymentStatus: false, // Only sum where payment is not received (paymentStatus = false)
        dueDate: {
          [Op.between]: [startDate, endDate], // Filter payments within the date range
        },
      },
    });

    return totalOverduePayment;
  } catch (error) {
    console.error("Error fetching overdue payments sum:", error);
    throw error;
  }
};

module.exports.getReceivedPaymentsGraph = async (req, res) => {
  try {
    const filterType = req?.query?.queryFilter;

    // Initialize the date range variables
    let startDate, endDate;

    // Check if the filterType is "month" or "year"
    if (filterType === "month") {
      // Set date range for current month
      startDate = moment().startOf("month").toDate(); // First day of the month
      endDate = moment().endOf("month").toDate(); // Last day of the month
    } else if (filterType === "year") {
      // Set date range for current year
      startDate = moment().startOf("year").toDate(); // First day of the year
      endDate = moment().endOf("year").toDate(); // Last day of the year
    } else {
      return res.status(400).send({
        status: 400,
        message: "Invalid filter type. Please use 'month' or 'year'.",
      });
    }

    // Query to get the list of companies and their total received payment sum
    const companiesWithPayments = await CompanyBill.findAll({
      attributes: [
        "companyId", // Group by companyId
        [sequelize.fn("SUM", sequelize.col("payAmount")), "totalPayment"], // Sum of payments
      ],
      where: {
        status: true,
        paymentStatus: true, // Only for paid payments
        paymentDate: {
          [Op.between]: [startDate, endDate], // Filter payments within the date range using Op.between
        },
      },
      group: ["companyId"], // Group by company
      include: [
        {
          model: Company, // Include the related company details
          as: "company",
          attributes: ["companyId", "name"], // Include necessary company fields
          required: true,
        },
      ],
    });

    return res.status(200).send({
      status: 200,
      data: companiesWithPayments,
    });
  } catch (error) {
    console.error("Error in crm manage dashboard getReceivedPaymentsGraph:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getReceivedPaymentsGraphCityWise = async (req, res) => {
  try {
    const filterType = req?.query?.queryFilter;

    // Initialize the date range variables
    let startDate, endDate;

    // Check if the filterType is "month" or "year"
    if (filterType === "month") {
      // Set date range for current month
      startDate = moment().startOf("month").toDate(); // First day of the month
      endDate = moment().endOf("month").toDate(); // Last day of the month
    } else if (filterType === "year") {
      // Set date range for current year
      startDate = moment().startOf("year").toDate(); // First day of the year
      endDate = moment().endOf("year").toDate(); // Last day of the year
    } else {
      return res.status(400).send({
        status: 400,
        message: "Invalid filter type. Please use 'month' or 'year'.",
      });
    }

    // Query to get the list of companies and their total received payment sum
    const companiesWithPayments = await CompanyBill.findAll({
      attributes: [
        "companyId", // Group by companyId
        [sequelize.fn("SUM", sequelize.col("payAmount")), "totalPayment"], // Sum of payments
      ],
      where: {
        status: true,
        paymentStatus: true, // Only for paid payments
        paymentDate: {
          [Op.between]: [startDate, endDate], // Filter payments within the date range using Op.between
        },
      },
      group: ["company.cityDetail.cityId"], // Group by company
      include: [
        {
          model: Company, // Include the related company details
          as: "company",
          attributes: ["companyId", "name"],
          include: [
            {
              model: City, // Include the related company details
              as: "cityDetail",
              attributes: ["cityId", "name"], // Include necessary company fields
              required: true,
            },
          ],
          required: true,
        },
      ],
    });

    return res.status(200).send({
      status: 200,
      data: companiesWithPayments,
    });
  } catch (error) {
    console.error("Error in crm manage dashboard getReceivedPaymentsGraph:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTopCompanies = async (req, res) => {
  try {
    const filterType = req?.query?.queryFilter;

    // Initialize the date range variables
    let startDate, endDate;

    // Check if the filterType is "month" or "year"
    if (filterType === "month") {
      // Set date range for current month
      startDate = moment().startOf("month").toDate(); // First day of the month
      endDate = moment().endOf("month").toDate(); // Last day of the month
    } else if (filterType === "year") {
      // Set date range for current year
      startDate = moment().startOf("year").toDate(); // First day of the year
      endDate = moment().endOf("year").toDate(); // Last day of the year
    } else {
      return res.status(400).send({
        status: 400,
        message: "Invalid filter type. Please use 'month' or 'year'.",
      });
    }

    // Query to get the list of companies and their total received payment sum
    const topTenCompanies = await CompanyBill.findAll({
      attributes: [
        "companyId", // Ensure to include companyId for grouping
        [sequelize.fn("SUM", sequelize.col("payAmount")), "totalPayment"], // Sum of payAmount
        "totalAmount",
        "cgstAmt",
        "sgstAmt",
        "igstAmt",
        "dueDate",
        "paymentStatus",
      ],
      where: {
        status: true,
        paymentDate: {
          [Op.between]: [startDate, endDate], // Filter payments within the date range
        },
      },
      group: ["companyId"], // Group by companyId
      order: [[sequelize.fn("SUM", sequelize.col("payAmount")), "DESC"]], // Order by total payment sum
      limit: 10, // Limit to top 10 companies
      include: [
        {
          model: Company, // Include the related company details
          as: "company",
          attributes: ["companyId", "name"], // Include necessary company fields
          required: true,
          include: [
            {
              model: Country, // Include the related country details
              as: "countryDetail",
              attributes: ["currencyName", "name"], // Include necessary company fields
              required: true,
            },
          ],
        },
      ],
    });

    return res.status(200).send({
      status: 200,
      data: topTenCompanies,
    });
  } catch (error) {
    console.error("Error in crm manage dashboard getTopCompanies:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTopOverduePaymentCompanies = async (req, res) => {
  try {
    const filterType = req?.query?.queryFilter;

    // Initialize the date range variables
    let startDate, endDate;

    // Check if the filterType is "month" or "year"
    if (filterType === "month") {
      // Set date range for current month
      startDate = moment().startOf("month").toDate(); // First day of the month
      endDate = moment().endOf("month").toDate(); // Last day of the month
    } else if (filterType === "year") {
      // Set date range for current year
      startDate = moment().startOf("year").toDate(); // First day of the year
      endDate = moment().endOf("year").toDate(); // Last day of the year
    } else {
      return res.status(400).send({
        status: 400,
        message: "Invalid filter type. Please use 'month' or 'year'.",
      });
    }

    // Query to get the list of companies and their total received payment sum
    const topTenCompanies = await CompanyBill.findAll({
      attributes: [
        "companyId", // Ensure to include companyId for grouping
        [sequelize.fn("SUM", sequelize.col("payAmount")), "totalPayment"], // Sum of payAmount
        "totalAmount",
        "cgstAmt",
        "sgstAmt",
        "igstAmt",
        "dueDate",
        "paymentStatus",
      ],
      where: {
        status: true,
        paymentStatus: false,
        dueDate: {
          [Op.between]: [startDate, endDate], // Filter payments within the date range
        },
      },
      group: ["companyId"], // Group by companyId
      order: [[sequelize.fn("SUM", sequelize.col("payAmount")), "DESC"]], // Order by total payment sum
      limit: 10, // Limit to top 10 companies
      include: [
        {
          model: Company, // Include the related company details
          as: "company",
          attributes: ["companyId", "name"], // Include necessary company fields
          required: true,
          include: [
            {
              model: Country, // Include the related country details
              as: "countryDetail",
              attributes: ["currencyName", "name"], // Include necessary company fields
              required: true,
            },
          ],
        },
      ],
    });

    return res.status(200).send({
      status: 200,
      data: topTenCompanies,
    });
  } catch (error) {
    console.error("Error in crm manage dashboard getTopOverduePaymentCompanies:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
