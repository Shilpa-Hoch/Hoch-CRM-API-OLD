const { User, Attendance, LoginHistory } = require("../config/database");
const moment = require("moment/moment");
const { Op } = require("sequelize");

module.exports.logoutAndInsertAttendance = async () => {
  try {
    const users = await User.findAll({ where: { status: true } });

    // The date will be today's date
    const today = moment().format("YYYY-MM-DD");

    for (const user of users) {
      const attendance = await Attendance.findOne({
        where: {
          userId: user?.userId,
          loginTime: {
            [Op.gte]: today, // Use greater than or equal to (Op.gte) for the current date
            [Op.lt]: moment(today).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
          },
          logoutTime: null,
        },
      });
      if (attendance) {
        attendance.logoutTime = new Date();
        attendance.save();
      }

      // logout in login history table

      const currentDate = moment().format("YYYY-MM-DD");
      const loginHistoryDetail = await LoginHistory.update(
        { logoutDate: new Date() },
        {
          where: {
            userId: user?.userId,
            loginDate: {
              [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
              [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
            },
            logoutDate: { [Op.eq]: null },
          },
        }
      );
    }
    console.log("Logged out users and inserted attendance records successfully!");
  } catch (error) {
    console.error("Error during logout and attendance insertion:", error);
  }
};
