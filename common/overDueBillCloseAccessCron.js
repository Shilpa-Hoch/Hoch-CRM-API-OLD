const { Op } = require("sequelize");
const {
  CompanyBill,
  Company,
  User,
  CronSetting,
} = require("../config/database");
const crypto = require("crypto");

module.exports.overDueBillCloseAccessCron = async () => {
  try {
    const isCronRun = await CronSetting.findOne({
      where: {
        name: "Overdue bill close access",
        activeStatus: true,
        isCompanyCron: false,
      },
    });
    if (isCronRun) {
      // console.log("OverDue Bill isCronRun");

      const todayDate = new Date();

      // Find all overdue bills where the payment status is false (not paid) and the due date is less than today
      const overdueBills = await CompanyBill.findAll({
        where: {
          status: true, // Bill is active (true)
          paymentStatus: false, // Payment not received (false)
          isActive: true, // Bill is active
          dueDate: {
            [Op.lt]: todayDate, // Due date is less than today's date
          },
        },
      });

      if (overdueBills.length) {
        for (const bill of overdueBills) {
          // Process each overdue bill

          const sessionId = crypto.randomBytes(16).toString("hex");

          await User.update(
            { currentSession: sessionId },
            {
              where: {
                companyId: bill.companyId,
                status: true,
                isAdmin: false,
              },
            }
          );

          await Company.update(
            { isPlanActive: false },
            { where: { companyId: bill.companyId, status: true } }
          );
        }
      }
    }
    console.log("OverDue Bill Close Access Cron completed");
  } catch (err) {
    console.log("Error in overDue Bill Close Access Cron: ", err);
  }
};
