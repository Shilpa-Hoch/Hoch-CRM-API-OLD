const express = require("express");
const app = express();

const apiRouter = express.Router();
const rolesRouter = require("./roles/roles");
const employeesRouter = require("./employees/employees");
const authRouter = require("./auth/auth");
const departmentsRouter = require("./department/department");
const categoryRouter = require("./masters/category");
const priorityRouter = require("./masters/priority");
const leaveTypeRouter = require("./masters/leaveType");
const holidaysRouter = require("./holiday/holiday");
const formAccessesRouter = require("./formAccess/formAccess");
const leavesRouter = require("./leaves/leaves");
const projectsRouter = require("./projects/projects");
const usersRouter = require("./users/users");
const tasksRouter = require("./tasks/tasks");
const designationRouter = require("./masters/designation");
const taskDetailsRouter = require("./taskDetails/taskDetails");
const designationLabelRouter = require("./masters/designationLabel");
const emailTemplatesRouter = require("./emailTemplates/emailTemplates");
const attendanceRouter = require("./attendance/attendance");
const languageRouter = require("./masters/language");
const notificationRouter = require("./notification/notification");
const dashboardRouter = require("./dashboard/dashboard");
const jobApplicationRouter = require("./jobApplications/jobApplications");
const loansRouter = require("./loan/loan");
const awardRouter = require("./masters/award");
const employeeAwardRouter = require("./employees/employeeAwards");
const eventsRouter = require("./event/event");
const letterRouter = require("./letter/letter");
const performanceEvolutionRouter = require("./performanceEvolution/performanceEvolution");
const screenCaptureRouter = require("./screenCapture/screenCapture");
const groupMastersRouter = require("./chat/groupMaster");
const chatRouter = require("./chat/chat");
const formHistoryRouter = require("./histories/formHistory");
const generalSettingRouter = require("./setting/generalSetting");
const emailHistoryRouter = require("./histories/emailHistory");
const loginHistoryRouter = require("./histories/loginHistory");
const countryRouter = require("./country/country");
const stateRouter = require("./state/state");
const cityRouter = require("./city/city");
const companyRouter = require("./company/company");
const modulePriceRouter = require("./modulePrice/modulePrice");
const companyModuleSubscriptionRouter = require("./subscription/companyModuleSubscription");
const employeeModuleSubscriptionRouter = require("./subscription/employeeModuleSubscription");
const employeeDSRRouter = require("./employees/employeeDSR");
const emailNotificationsRouter = require("./emailNotifications/emailNotifications");
const companyPayRouter = require("./companyPay/companyPay");
const companyBillRouter = require("./companyBill/companyBill");
const policyDocumentRouter = require("./policyDocument/policyDocument");
const documentRouter = require("./document/document");
const percentageRouter = require("./percentage/percentage");
const tdsRouter = require("./tds/tds");
const expenseCodeRouter = require("./expenseCode/expenseCode");
const performanceMasterRouter = require("./performanceMaster/performanceMaster");
const unitRouter = require("./unit/unit");
const clientRouter = require("./client/client");
const supplierRouter = require("./supplier/supplier");
const interviewTypeRouter = require("./interviewType/interviewType");
const teamRouter = require("./team/team");
const expenseRouter = require("./expense/expense");
const invoiceRouter = require("./invoice/invoice");
const billTermsAndConditionRouter = require("./billTermsAndCondition/billTermsAndCondition");
const salaryCreditMasterRouter = require("./masters/salaryCreditMaster");
const salaryDebitMasterRouter = require("./masters/salaryDebitMaster");
const commonRouter = require("./common/common");
const feedbackRouter = require("./feedback/feedback");
const salaryOtherAllowanceMasterRouter = require("./masters/salaryOtherAllowanceMaster");
const additionalAllowanceRouter = require("./salary/additionalAllowance");
const errorHandlingRouter = require("./errorHandling/errorHandling");
const salaryPackageRouter = require("./salary/salaryPackage");
const employeeDashboardRouter = require("./dashboard/employeeDashboard");
const crmManageDashboardRouter = require("./dashboard/crmManageDashboard");
const mailerRouter = require("./notification/mailer");
const workingDayConfigRouter = require("./masters/workingDayConfig");
const salaryRouter = require("./salary/salary");
const orderRouter = require("./order/order");
const sampleNotificationsRouter = require("./sampleNotifications/sampleNotifications");
const emailNotificationFooterRouter = require("./setting/emailNotificationFooter");
const cvScannerRouter = require("./cvScanner/cvScanner");
const cvResultRouter = require("./cvScanner/cvResult");
const companySMTPRouter = require("./companySMTPDetail/company");
const cronSettingRouter = require("./setting/cronSetting");
const twoFactorAuthenticationSettingRouter = require("./setting/twoFactorAuthenticationSetting");
const responseRouter = require("./chatbot/response");
const topicRouter = require("./chatbot/topic");
const chatbotRouter = require("./chatbot/chatbot");
const screenCaptureFileUploadRouter = require("./screenCaptureFileUpload/screenCaptureFileUpload");
const chatbotTicketRouter = require("./chatbot/chatbotTicket");
const cronHistoryRouter = require("./setting/cronHistory");

apiRouter.use("/auth", authRouter);
apiRouter.use("/roles", rolesRouter);
apiRouter.use("/projects", projectsRouter);
apiRouter.use("/tasks", tasksRouter);
apiRouter.use("/tasks/:taskId/task-details", taskDetailsRouter);
apiRouter.use("/leaves", leavesRouter);
apiRouter.use("/screenCaptureFileUpload", screenCaptureFileUploadRouter);
apiRouter.use("/form-accesses", formAccessesRouter);
apiRouter.use("/holidays", holidaysRouter);
apiRouter.use("/loans", loansRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/employees/awards", employeeAwardRouter);
apiRouter.use("/employees/dsr", employeeDSRRouter);
apiRouter.use("/employees", employeesRouter);
apiRouter.use("/departments", departmentsRouter);
apiRouter.use("/category", categoryRouter);
apiRouter.use("/workingDayConfig", workingDayConfigRouter);
apiRouter.use("/email-templates", emailTemplatesRouter);
apiRouter.use("/emailNotification", emailNotificationsRouter);
apiRouter.use("/priority", priorityRouter);
apiRouter.use("/leaveType", leaveTypeRouter);
apiRouter.use("/salaryCredit", salaryCreditMasterRouter);
apiRouter.use("/salaryDebit", salaryDebitMasterRouter);
apiRouter.use("/salaryOtherAllowance", salaryOtherAllowanceMasterRouter);
apiRouter.use("/designation", designationRouter);
apiRouter.use("/designation-label", designationLabelRouter);
apiRouter.use("/attendance", attendanceRouter);
apiRouter.use("/language", languageRouter);
apiRouter.use("/award", awardRouter);
apiRouter.use("/letter", letterRouter);
apiRouter.use("/events", eventsRouter);
apiRouter.use("/notification", notificationRouter);
apiRouter.use("/mailer", mailerRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/employee/dashboard", employeeDashboardRouter);
apiRouter.use("/crmManage/dashboard", crmManageDashboardRouter);
apiRouter.use("/job-applications", jobApplicationRouter);
apiRouter.use("/performance/evolution", performanceEvolutionRouter);
apiRouter.use("/unit", unitRouter);
apiRouter.use("/client", clientRouter);
apiRouter.use("/supplier", supplierRouter);
apiRouter.use("/interviewType", interviewTypeRouter);
apiRouter.use("/team", teamRouter);

apiRouter.use("/screen/capture", screenCaptureRouter);
apiRouter.use("/performanceMaster", performanceMasterRouter);

// error handling routes
apiRouter.use("/errorHandling", errorHandlingRouter);

//account routes
apiRouter.use("/expenses", expenseRouter);
apiRouter.use("/invoices", invoiceRouter);

// chat routes

apiRouter.use("/group/master", groupMastersRouter);
apiRouter.use("/chat", chatRouter);

// History routes

apiRouter.use("/history/form", formHistoryRouter);
apiRouter.use("/history/email", emailHistoryRouter);
apiRouter.use("/history/login", loginHistoryRouter);

// Setting routes

apiRouter.use("/settings/general", generalSettingRouter);
apiRouter.use("/settings/emailNotificationFooter", emailNotificationFooterRouter);
apiRouter.use("/settings/cron", cronSettingRouter);
apiRouter.use("/settings/cron/history", cronHistoryRouter);
apiRouter.use("/settings/twoFactorAuthentication", twoFactorAuthenticationSettingRouter);

// country,state & city routes

apiRouter.use("/countries", countryRouter);
apiRouter.use("/", stateRouter);
apiRouter.use("/", cityRouter);
apiRouter.use("/sampleEmailNotification", sampleNotificationsRouter);

//compnay routes
apiRouter.use("/company", companyRouter);
apiRouter.use("/module/price", modulePriceRouter);
apiRouter.use("/companyPay", companyPayRouter);
apiRouter.use("/bill", companyBillRouter);
apiRouter.use("/percentage", percentageRouter);
apiRouter.use("/tds", tdsRouter);
apiRouter.use("/expenseCode", expenseCodeRouter);
apiRouter.use("/billTermsAndCondition", billTermsAndConditionRouter);
apiRouter.use("/companySMTPDetail", companySMTPRouter);

//subscription Router
apiRouter.use("/modules/subscribe/company", companyModuleSubscriptionRouter);
apiRouter.use("/modules/subscribe/employee", employeeModuleSubscriptionRouter);

apiRouter.use("/feedback", feedbackRouter);

//salary routes
apiRouter.use("/additionalAllowance", additionalAllowanceRouter);
apiRouter.use("/salaryPackage", salaryPackageRouter);
apiRouter.use("/salary", salaryRouter);

// policy routes
apiRouter.use("/policyDocument", policyDocumentRouter);

// document routes
apiRouter.use("/document", documentRouter);

//common Routes
apiRouter.use("/common", commonRouter);

// create payement order
apiRouter.use("/order", orderRouter);

// cvScannerRoutes
apiRouter.use("/cv-scanner", cvScannerRouter);

apiRouter.use("/cv-result", cvResultRouter);

// chatbot routes

apiRouter.use("/chatboat", chatbotRouter);
apiRouter.use("/chatboat/response", responseRouter);
apiRouter.use("/chatboat/topic", topicRouter);

//ticket routes
apiRouter.use("/chatbot-ticket/", chatbotTicketRouter);

//  check git user name
module.exports = apiRouter;
