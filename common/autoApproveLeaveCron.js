const { Company, Leave, CronSetting } = require("../config/database");
const moment = require("moment/moment");
const { Op } = require("sequelize");
const { addCronErrorHandling } = require("./errorHandling");
const { addCronHistory } = require("./addCronHistory");

// module.exports.autoApproveLeave = async () => {
//   try {
//     const companies = await Company.findAll({
//       where: { status: true, isActive: true },
//       include: [
//         {
//           required: false,
//           model: CronSetting,
//           as: "cronSettings",
//           attributes: ["name", "companyId", "activeStatus"],
//           where: {
//             name: "Auto leave approve",
//             activeStatus: true,
//           },
//         },
//       ],
//     });

//     const yesterdayStart = moment().subtract(1, "days").startOf("day").toDate(); // Start of the previous day
//     const yesterdayEnd = moment().subtract(1, "days").endOf("day").toDate(); // End of the previous day

//     for (const company of companies) {
//       const isCronRun = company.cronSettings.find(
//         (val) => val.name === "Auto leave approve" && val.activeStatus === true
//       );
//       if (isCronRun) {
//         const leaves = await Leave.update(
//           { leaveStatus: "accepted", isAutoApprove: true },
//           {
//             where: {
//               isNormalLeave: true,
//               status: true,
//               leaveStatus: "pending",
//               companyId: company?.companyId,
//               fromDate: {
//                 [Op.between]: [yesterdayStart, yesterdayEnd], // Match fromDate between the start and end of today
//               },
//             },
//           }
//         );
//         // console.log(leaves);
//       }
//     }
//     console.log("Auto approve leave Cron run successfully.");
//   } catch (error) {
//     console.error("Error Random password set:", error);
//   }
// };

module.exports.autoApproveLeave = async (companyId, cronName, cronRunDate) => {
  let startTime = new Date();

  try {
    const company = await Company.findOne({
      where: { companyId, status: true, isActive: true },
      include: [
        {
          model: CronSetting,
          as: "cronSettings",
          attributes: ["name", "activeStatus"],
          where: { name: "Auto leave approve", activeStatus: true },
        },
      ],
    });

    if (!company) return;

    let yesterdayStart = moment().subtract(1, "days").startOf("day").toDate();
    let yesterdayEnd = moment().subtract(1, "days").endOf("day").toDate();

    if (cronRunDate) {
      yesterdayStart = moment(cronRunDate)
        .subtract(1, "days")
        .startOf("day")
        .toDate();
      yesterdayEnd = moment(cronRunDate)
        .subtract(1, "days")
        .endOf("day")
        .toDate();
    }

    const result = await Leave.update(
      { leaveStatus: "accepted", isAutoApprove: true },
      {
        where: {
          isNormalLeave: true,
          status: true,
          leaveStatus: "pending",
          companyId,
          fromDate: { [Op.between]: [yesterdayStart, yesterdayEnd] },
        },
      }
    );

    console.log(
      `================ Auto approve leave cron ran for Company ID ================ : ${companyId}========== ${result}`
    );
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error in autoApproveLeave:", error);
    let newErr = addCronErrorHandling(companyId, cronName, error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};
