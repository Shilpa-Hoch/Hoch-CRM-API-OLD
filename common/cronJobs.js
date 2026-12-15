const cron = require("node-cron");
const { CronSetting } = require("../config/database");
const { Op } = require("sequelize");

const cronJobs = {}; // Store running cron jobs

// Function to dynamically schedule cron jobs
const scheduleCompanyCrons = async () => {
  try {
    console.log("Initializing Cron Jobs...");

    const cronSettings = await CronSetting.findAll({
      where: {
        activeStatus: true,
        name: { [Op.ne]: "Screen capture notification" },
      },
      attributes: ["companyId", "name", "cronTime"],
    });

    for (const setting of cronSettings) {
      const { companyId, name, cronTime } = setting;
      if (!cronTime) continue; // Skip if no cronTime is set

      // Map cron job names to their respective environment variables
      const cronEnvMap = {
        "Set random password for all users": process.env.REGENERATE_PASSWORD_USER_CRON,
        "Set random password for admin": process.env.REGENERATE_PASSWORD_ADMIN_CRON,
        "Caluculate bill & generate": process.env.BILL_GENERATE_CRON,
        "Generate salary": process.env.SALARY_GENERATE_CRON,
        "Overdue bill close access": process.env.OVERDUE_BILL_CLOSE_ACCESS_CRON,
        "Overdue bill send notification": process.env.OVERDUE_BILL_SEND_NOTIFICATION_CRON,
        "Auto leave approve": process.env.LEAVE_AUTO_APPROVE_CRON,
        "Add absent leave": process.env.LEAVE_ABSENT_CRON,
        "Auto logout": process.env.AUTO_LOGOUT_CRON,
        "Add attendance leave": process.env.LEAVE_ATTENDANCE_CRON,
        "Add DSR leave": process.env.LEAVE_DSR_CRON,
        "Add late mark": process.env.LEAVE_LATE_MARK_CRON,
        // "Screen capture notification": process.env.SCREEN_CAPTURE_CRON,
      };

      // Check if the cron job is enabled in the ENV file
      if (cronEnvMap[name] === "true") {
        scheduleCronJob(companyId, name, cronTime);
      } else {
        // console.log(
        //   `❌ Skipping cron: ${name} for Company ID: ${companyId} (Disabled in ENV)`
        // );
      }
    }
  } catch (error) {
    console.error("Error scheduling cron jobs:", error);
  }
};
// Function to schedule or update a specific cron job
const scheduleCronJob = (companyId, name, cronTime) => {
  const jobKey = `${companyId}-${name}`;

  // If the cron job already exists, stop it before rescheduling
  if (cronJobs[jobKey]) {
    cronJobs[jobKey].stop();
  }

  cronJobs[jobKey] = cron.schedule(cronTime, () => {
    runCronFunction(name, companyId);
  });

  // console.log(
  //   `✅ Scheduled cron: ${name} for Company ID: ${companyId} at ${cronTime}`
  // );
};

// Function to trigger the correct cron job function
const runCronFunction = (cronName, companyId) => {
  switch (cronName) {
    case "Set random password for all users":
      setRandomPasswordForUser(companyId, "Set random password for all users");
      break;
    case "Set random password for admin":
      setRandomPasswordForAdmin(companyId, "Set random password for admin");
      break;
    case "Caluculate bill & generate":
      calculateCompanyBill(companyId, "Caluculate bill & generate");
      break;
    case "Generate salary":
      generateSalary(companyId, "Generate salary");
      break;
    case "Overdue bill close access":
      overDueBillCloseAccessCron(companyId, "Overdue bill close access");
      break;
    case "Overdue bill send notification":
      overDueBillNotificaitonCron(companyId, "Overdue bill send notification");
      break;
    case "Auto leave approve":
      autoApproveLeave(companyId, "Auto leave approve");
      break;
    case "Add absent leave":
      addAbsentLeaveCron(companyId, "Add absent leave");
      break;
    case "Auto logout":
      logoutAndUpdateTime(companyId, "Auto logout");
      break;
    case "Add attendance leave":
      addAttendanceLeave(companyId, "Add attendance leave");
      break;
    case "Add DSR leave":
      addDSRLeave(companyId, "Add DSR leave");
      break;
    case "Add late mark":
      addLateMark(companyId, "Add late mark");
      break;
    // case "Screen capture notification":
    //   screenCaptureCron(companyId, "Screen capture notification");
    //   break;
    default:
      console.warn(`⚠️ Unknown cron job: ${cronName} for Company ID: ${companyId}`);
  }
};

// Function to update cron dynamically when settings change
const updateCompanyCron = async (companyId, cronName) => {
  try {
    const updatedSetting = await CronSetting.findOne({
      where: { companyId, name: cronName, activeStatus: true },
      attributes: ["name", "cronTime"],
    });

    if (!updatedSetting) {
      console.warn(`⚠️ Cron job not found or inactive: ${cronName} for Company ID: ${companyId}`);
      return;
    }

    const { name, cronTime } = updatedSetting;
    if (!cronTime) {
      console.warn(`⚠️ No cron time set for ${name}, skipping update.`);
      return;
    }

    // Reschedule only the updated cron job
    scheduleCronJob(companyId, name, cronTime);

    console.log(`✅ Updated cron: ${name} for Company ID: ${companyId} at ${cronTime}`);
  } catch (error) {
    console.error(`Error updating cron job ${cronName} for Company ID: ${companyId}:`, error);
  }
};

// Ensure cron jobs run continuously when the backend server starts
scheduleCompanyCrons();

// Export the update function
module.exports = { scheduleCompanyCrons, updateCompanyCron };
