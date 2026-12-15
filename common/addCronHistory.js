const { CronHistory } = require("../config/database");
const { addCronErrorHandling } = require("./errorHandling");

module.exports.addCronHistory = async (
  companyId,
  cronName,
  startTime,
  endTime,
  cronStatus,
  error,
  userId
) => {
  try {
    let data = {
      userId: userId,
      companyId: companyId,
      cronName: cronName,
      startTime: startTime,
      endTime: endTime,
      errorMessage: error?.message,
      errorDetail: error,
      cronStatus: cronStatus,
    };
    const newErr = await CronHistory.create(data);
    return newErr;
  } catch (error) {
    console.error("Error during add error handling:", error);
    let newErr = addCronErrorHandling(companyId, "addCronHistory", error);
  }
};

module.exports.addSCCronHistory = async (
  companyId,
  cronName,
  startTime,
  endTime,
  cronStatus,
  error
) => {
  try {
    let data = {
      companyId: companyId,
      cronName: cronName,
      startTime: startTime,
      endTime: endTime,
      errorMessage: error?.message,
      errorDetail: error,
      cronStatus: cronStatus,
      status: false,
    };

    const newErr = await CronHistory.create(data);
    return newErr;
  } catch (error) {
    console.error(
      "Error during add error cron history for screen capture:",
      error
    );
    let newErr = addCronErrorHandling(companyId, "addCronHistory", error);
  }
};
