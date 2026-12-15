const { addAbsentLeaveCron } = require("./addAbsentLeaveCron");
const { logoutAndUpdateTime, addAttendanceLeave } = require("./attendanceLeaveCron");
const { autoApproveLeave } = require("./autoApproveLeaveCron");
const { addDSRLeave } = require("./dsrLeaveCron");
const { addLateMark } = require("./addLateMarkCron");

module.exports.leaveCron = async () => {
  try {
    // Automatically approve any pending leave from the previous day
    await autoApproveLeave();
    // Automatically set leave if the user has no holiday or non-working day and no punch-in time is found
    await addAbsentLeaveCron();
    // If a user's logout time is not found, meaning they forgot to punch out, set the logout time based on their working hours calculated from the punch-in time.
    await logoutAndUpdateTime();
    // If an employee has punched in but their working hours do not match the expected working hours, a leave should be assigned.
    await addAttendanceLeave();
    // If an employee's DSR is pending or their DSR hours do not align with the expected working hours, a leave should be assigned.
    await addDSRLeave();
    // Mark the user as late if they punch in after their start time plus the grace period. Additionally, assign a late mark leave if the user's late marks exceed the limit set by the company.
    await addLateMark();
    console.log("All leave cron run successfully..");
  } catch (error) {
    console.error("Error during leave processing:", error);
  }
};
