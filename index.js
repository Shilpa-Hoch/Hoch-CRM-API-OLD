const express = require("express");
const app = express();
const bodyParser = require("body-parser");
const apiRouter = require("./routes/v1");
const cors = require("cors");
const { sequelize } = require("./config/database");
const cron = require("node-cron");
require("dotenv").config();
const http = require("http");
const { initializeSocket } = require("./common/soket");
const { screenCaptureCron } = require("./common/screenCaptureCron");
const { scheduleCompanyCrons } = require("./common/cronJobs");
const server = http.createServer(app);

app.use(bodyParser.json({ limit: "100mb" }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors());

app.use(express.static(__dirname + "/public"));
app.use("/uploads", express.static("uploads"));

const port = process.env.PORT || 5000;

app.use("/api/v1", apiRouter);

// cron.schedule(process.env.REGENERATE_PASSWORD_CRON_TIME, () => {
//   setRandomPassword();
// });

// // This will run the calculateCompanyBill function at midnight on the 1st of every month.
// cron.schedule(process.env.BILL_GENERATE_CRON_TIME, () => {
//   calculateCompanyBill();
// });

// cron.schedule(process.env.SALARY_GENERATE_CRON_TIME, () => {
//   generateSalary();
// });

// cron.schedule(process.env.OVERDUE_BILL_ACCESS_CRON_TIME, () => {
//   overDueBillCloseAccessCron();
// });

// cron.schedule(process.env.PAYMENT_OVERDUE_CRON_TIME, async () => {
//   await overDueBillNotificaitonCron();
// });

// cron.schedule(process.env.LEAVE_CRON, () => {
//   leaveCron();
// });

if (process.env.SCREEN_CAPTURE_CRON === "true") {
  cron.schedule(process.env.SCREEN_CAPTURE_CRON_TIME, async () => {
    await screenCaptureCron();
  });
}

// Initialize cron jobs when the server starts

scheduleCompanyCrons();

sequelize
  .authenticate()
  // .sync()
  // .sync({ alter: true })
  // .close()
  .then(() => {
    console.log("Database connection has been established successfully.");
    server.listen(port, () => console.log("App listening on port " + port));
  })
  .catch((error) => {
    console.error("Unable to connect to the database:", error);
  });

// Initialize Soket
initializeSocket(server);

// Gracefully close the database connection on process exit
process.on("SIGINT", async () => {
  console.log("Received SIGINT. Closing database connection...");
  try {
    await sequelize.close();
    console.log("Database connection closed.");
    process.exit(0);
  } catch (error) {
    console.error("Error closing database connection:", error);
    process.exit(1);
  }
});

process.on("SIGTERM", async () => {
  console.log("Received SIGTERM. Closing database connection...");
  try {
    await sequelize.close();
    console.log("Database connection closed.");
    process.exit(0);
  } catch (error) {
    console.error("Error closing database connection:", error);
    process.exit(1);
  }
});
