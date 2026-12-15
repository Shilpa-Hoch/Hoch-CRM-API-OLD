const { Sequelize } = require("sequelize");
require("dotenv").config();

const defineUser = require("../models/user");
const defineDepartment = require("../models/department");
const defineDesignationLabel = require("../models/designationLabel");
const defineDesignationMaster = require("../models/designationMaster");
const defineLeaveTypeMaster = require("../models/leaveTypeMaster");
const defineFormMaster = require("../models/role");
const defineFormAccess = require("../models/formAccess");
const defineCategoryMaster = require("../models/categoryMaster");
const definePriorityMaster = require("../models/priorityMaster");
const defineEmployee = require("../models/employee");
const defineEmployeeBankDetail = require("../models/employeeBankDetail");
const defineEmployeeEducationDetail = require("../models/employeeEducationDetail");
const defineEmployeeExperienceDetail = require("../models/employeeExperienceDetail");
const defineEmployeePersonalDetail = require("../models/employeePersonalDetail");
const defineProject = require("../models/project");
const defineProjectDetail = require("../models/projectDetail");
const defineProjectDocuments = require("../models/projectDocuments");
const defineTask = require("../models/task");
const defineTaskDetail = require("../models/taskDetail");
const defineTaskDocuments = require("../models/taskDocuments");
const defineTaskDetailDocuments = require("../models/taskDetailDocuments");
const defineLeave = require("../models/leave");
const definePayment = require("../models/payment");
const defineExpenses = require("../models/expenses");
const defineNotificationMaster = require("../models/notificationMaster");
const defineHoliday = require("../models/holiday");
const defineLoan = require("../models/loan");
const defineLoanGenerate = require("../models/loanGenerate");
const defineLoanEMIDetail = require("../models/loanEMIDetail");
const defineEmailTemplate = require("../models/emailTemplate");
const defineAttendance = require("../models/attendance");
const defineLanguageMaster = require("../models/languageMaster");
const defineEmployeeLanguageDetail = require("../models/employeeLanguageDetail");
const defineJobApplication = require("../models/jobApplication");
const defineInterview = require("../models/interview");
const defineInterviewDetail = require("../models/interviewDetail");
const defineAwardMaster = require("../models/awardMaster");
const defineEmployeeAward = require("../models/employeeAwardDetail");
const defineEvent = require("../models/event");
const defineLetter = require("../models/letter");
const definePerformanceEvolution = require("../models/performanceEvolution");
const defineScreenCapture = require("../models/screenCapture");
const defineChatMessage = require("../models/chatMessage");
const defineGroupMember = require("../models/groupMembers");
const defineGroupMaster = require("../models/groupMaster");
const defineChatReactEmoji = require("../models/chatReactEmoji");
const defineGroupMemberHistoryMaster = require("../models/groupMemberHistoryMaster");
const defineGroupMemberHistory = require("../models/groupMemberHistory");
const defineLoginHistory = require("../models/loginHistory");
const defineFormHistory = require("../models/formHistory");
const defineEmailHistory = require("../models/emailHistory");
const defineCompany = require("../models/company");
const defineCountry = require("../models/country");
const defineState = require("../models/state");
const defineCity = require("../models/city");
const defineCompanyModule = require("../models/companyModules");
const defineEmployeeDSR = require("../models/employeeDSR");
const defineModulePrice = require("../models/modulePrice");
const defineEmployeeModule = require("../models/employeeModuleSubscription");
const defineEmailNotification = require("../models/emailNotification");
const defineCompanyPay = require("../models/companyPay");
const defineCompanyBill = require("../models/companybill");
const definePolicyDocument = require("../models/policyDocument");
const defineDocument = require("../models/document");
const defineDocumentUsers = require("../models/documentUsers");
const defineDocumentComments = require("../models/documentComments");
const definePercentage = require("../models/percentage");
const defineTDS = require("../models/tds");
const defineExpenseCode = require("../models/expenseCode");
const definePerformanceMaster = require("../models/performanceMaster");
const defineUnit = require("../models/unit");
const defineClient = require("../models/client");
const defineSupplier = require("../models/supplier");
const defineInterviewType = require("../models/interviewType");
const defineTeam = require("../models/team");
const defineTeamMember = require("../models/teamMember");
const definePerformanceEvolutionEntry = require("../models/performanceEvolutionEntry");
const defineExpensesDetail = require("../models/expensesDetail");
const defineInvoice = require("../models/invoice");
const defineInvoiceDetail = require("../models/invoiceDetail");
const defineInterviewQuestion = require("../models/interviewQuestion");
const defineCandidateQuestion = require("../models/candidateQuestion");
const defineCandidateExeperienceDetail = require("../models/candidateExperienceDetail");
const defineGroupMessageStatus = require("../models/GroupMessageStatus");
const defineBillTermsAndCondition = require("../models/billTermsAndCondition");
const defineSalaryCreditMaster = require("../models/salaryCreditMaster");
const defineSalaryDebitMaster = require("../models/salaryDebitMaster");
const defineFeedback = require("../models/feedback");
const defineOtherAllowanceMaster = require("../models/otherAllowanceMaster");
const defineAdditionalAllowance = require("../models/additionalAllowance");
const defineAdditionalAllowanceDetail = require("../models/additionalAllowanceDetail");
const defineErrorHandling = require("../models/errorHandling");
const defineEmployeeSalaryPackage = require("../models/EmployeeSalaryPackage");
const defineEmployeeSalaryCreditAllowance = require("../models/EmployeeSalaryCreditAllowance");
const defineEmployeeSalaryDebitAllowance = require("../models/EmployeeSalaryDebitAllowance");
const defineTimezone = require("../models/timezone");
const defineEmployeeWorkDetail = require("../models/employeeWorkDetail");
const defineMailer = require("../models/mailer");
const defineMailerDetail = require("../models/mailerDetail");
const defineWorkingDay = require("../models/workingDayConfig");
const defineNonWorkingDay = require("../models/nonWorkingDay");
const defineEmployeeSalary = require("../models/EmployeeSalary");
const defineSampleTemplate = require("../models/sampleTemplate");
const defineEmployeeSalaryDetail = require("../models/EmployeeSalaryDetail");
const defineOrder = require("../models/order");
const defineEmailNotificationFooter = require("../models/emailNotificationFooter");
const defineCompanyBillHistoryNew = require("../models/companyBillHistroyNew");
const defineRegularizeHolidayLeave = require("../models/regularizeHolidayLeave");
const defineCvScanner = require("../models/cvScanner");
const defineCvResult = require("../models/cvResult");
const defineCvScannerProcess = require("../models/cvScannerProcess");
const defineCompanySMTPDetail = require("../models/companySMTPDetail");
const defineCronSetting = require("../models/cronSetting");
const defineMeetingUser = require("../models/meetingUser");
const defineFavouriteChat = require("../models/favouriteChat");
const defineEmployeeDocument = require("../models/employeeDocument");
const defineResponse = require("../models/response");
const defineTopic = require("../models/topic");
const defineChatbotMapping = require("../models/chatbotMapping");
const defineChatbot = require("../models/chatbot");
const defineScreenCaptureFileUpload = require("../models/screenCaptureFileUpload");
const defineChatbotTicket = require("../models/chatbotTicket");
const defineChatBotMessage = require("../models/chatbotMessage");
const defineCronHistory = require("../models/cronHistory");
const defineCronTime = require("../models/cronTime");
const defineUploadScreenCaptureManual = require("../models/uploadScreenCaptureManual");
const defineCountryTimezone = require("../models/countryTimezone");

const sequelize = new Sequelize(process.env.DATABASE_NAME, process.env.DATABASE_USERNAME, process.env.DATABASE_PASSWORD, {
  host: process.env.DATABASE_HOST,
  dialect: "mysql",
  port: process.env.DATABASE_PORT,
  logging: false,
  timezone: "+00:00", // Use this format for UTC timezone
  pool: {
    max: 50, // Set this lower than MySQL max_connections
    min: 5,
    idle: 900000, // 15 minutes in milliseconds (15  60  1000)
    evict: 300000, // 5 minutes in milliseconds (5  60  1000)
  },
  // logging: true,
});

const models = {
  Company: defineCompany(sequelize, Sequelize.DataTypes),
  User: defineUser(sequelize, Sequelize.DataTypes),
  Employee: defineEmployee(sequelize, Sequelize.DataTypes),
  BillTermsAndCondition: defineBillTermsAndCondition(sequelize, Sequelize.DataTypes),
  CountryTimezone: defineCountryTimezone(sequelize, Sequelize.DataTypes),
  ChatBotMessage: defineChatBotMessage(sequelize, Sequelize.DataTypes),
  ChatbotMapping: defineChatbotMapping(sequelize, Sequelize.DataTypes),
  Chatbot: defineChatbot(sequelize, Sequelize.DataTypes),
  ChatbotTicket: defineChatbotTicket(sequelize, Sequelize.DataTypes),
  UploadScreenCaptureManual: defineUploadScreenCaptureManual(sequelize, Sequelize.DataTypes),
  CronTime: defineCronTime(sequelize, Sequelize.DataTypes),
  CronHistory: defineCronHistory(sequelize, Sequelize.DataTypes),
  ErrorHandling: defineErrorHandling(sequelize, Sequelize.DataTypes),
  CronSetting: defineCronSetting(sequelize, Sequelize.DataTypes),
  ScreenCaptureFileUpload: defineScreenCaptureFileUpload(sequelize, Sequelize.DataTypes),
  Response: defineResponse(sequelize, Sequelize.DataTypes),
  Topic: defineTopic(sequelize, Sequelize.DataTypes),
  EmployeeDocument: defineEmployeeDocument(sequelize, Sequelize.DataTypes),
  TaskDetail: defineTaskDetail(sequelize, Sequelize.DataTypes),
  Task: defineTask(sequelize, Sequelize.DataTypes),
  GroupMessageStatus: defineGroupMessageStatus(sequelize, Sequelize.DataTypes),
  GroupMember: defineGroupMember(sequelize, Sequelize.DataTypes),
  GroupMemberHistory: defineGroupMemberHistory(sequelize, Sequelize.DataTypes),
  FavouriteChat: defineFavouriteChat(sequelize, Sequelize.DataTypes),
  CvScannerProcess: defineCvScannerProcess(sequelize, Sequelize.DataTypes),
  CvScanner: defineCvScanner(sequelize, Sequelize.DataTypes),
  CvResult: defineCvResult(sequelize, Sequelize.DataTypes),
  EmployeeExperienceDetail: defineEmployeeExperienceDetail(sequelize, Sequelize.DataTypes),
  GroupMaster: defineGroupMaster(sequelize, Sequelize.DataTypes),
  EmployeeBankDetail: defineEmployeeBankDetail(sequelize, Sequelize.DataTypes),
  Leave: defineLeave(sequelize, Sequelize.DataTypes),
  MeetingUser: defineMeetingUser(sequelize, Sequelize.DataTypes),
  Event: defineEvent(sequelize, Sequelize.DataTypes),
  CompanySMTPDetail: defineCompanySMTPDetail(sequelize, Sequelize.DataTypes),
  SalaryCreditMaster: defineSalaryCreditMaster(sequelize, Sequelize.DataTypes),
  SalaryDebitMaster: defineSalaryDebitMaster(sequelize, Sequelize.DataTypes),
  LeaveTypeMaster: defineLeaveTypeMaster(sequelize, Sequelize.DataTypes),
  RegularizeHolidayLeave: defineRegularizeHolidayLeave(sequelize, Sequelize.DataTypes),
  CompanyBillHistoryNew: defineCompanyBillHistoryNew(sequelize, Sequelize.DataTypes),
  EmailNotificationFooter: defineEmailNotificationFooter(sequelize, Sequelize.DataTypes),
  Order: defineOrder(sequelize, Sequelize.DataTypes),
  SampleTemplate: defineSampleTemplate(sequelize, Sequelize.DataTypes),
  EmailNotification: defineEmailNotification(sequelize, Sequelize.DataTypes),
  EmployeeSalary: defineEmployeeSalary(sequelize, Sequelize.DataTypes),
  EmployeeSalaryDetail: defineEmployeeSalaryDetail(sequelize, Sequelize.DataTypes),
  WorkingDayConfig: defineWorkingDay(sequelize, Sequelize.DataTypes),
  NonWorkingDay: defineNonWorkingDay(sequelize, Sequelize.DataTypes),
  Mailer: defineMailer(sequelize, Sequelize.DataTypes),
  MailerDetail: defineMailerDetail(sequelize, Sequelize.DataTypes),
  EmployeeWorkDetail: defineEmployeeWorkDetail(sequelize, Sequelize.DataTypes),
  Timezone: defineTimezone(sequelize, Sequelize.DataTypes),
  EmployeeSalaryPackage: defineEmployeeSalaryPackage(sequelize, Sequelize.DataTypes),
  EmployeeSalaryCreditAllowance: defineEmployeeSalaryCreditAllowance(sequelize, Sequelize.DataTypes),
  EmployeeSalaryDebitAllowance: defineEmployeeSalaryDebitAllowance(sequelize, Sequelize.DataTypes),
  OtherAllowanceMaster: defineOtherAllowanceMaster(sequelize, Sequelize.DataTypes),
  AdditionalAllowanceDetail: defineAdditionalAllowanceDetail(sequelize, Sequelize.DataTypes),
  AdditionalAllowance: defineAdditionalAllowance(sequelize, Sequelize.DataTypes),
  Feedback: defineFeedback(sequelize, Sequelize.DataTypes),

  CompanyBill: defineCompanyBill(sequelize, Sequelize.DataTypes),
  PerformanceMaster: definePerformanceMaster(sequelize, Sequelize.DataTypes),
  PerformanceEvolution: definePerformanceEvolution(sequelize, Sequelize.DataTypes),
  PerformanceEvolutionEntry: definePerformanceEvolutionEntry(sequelize, Sequelize.DataTypes),
  Expenses: defineExpenses(sequelize, Sequelize.DataTypes),
  Invoice: defineInvoice(sequelize, Sequelize.DataTypes),
  InvoiceDetail: defineInvoiceDetail(sequelize, Sequelize.DataTypes),
  JobApplication: defineJobApplication(sequelize, Sequelize.DataTypes),
  Interview: defineInterview(sequelize, Sequelize.DataTypes),
  InterviewDetail: defineInterviewDetail(sequelize, Sequelize.DataTypes),
  InterviewQuestion: defineInterviewQuestion(sequelize, Sequelize.DataTypes),
  CandidateQuestion: defineCandidateQuestion(sequelize, Sequelize.DataTypes),
  CandidateExperienceDetail: defineCandidateExeperienceDetail(sequelize, Sequelize.DataTypes),
  Percentage: definePercentage(sequelize, Sequelize.DataTypes),
  Tds: defineTDS(sequelize, Sequelize.DataTypes),
  ExpenseCode: defineExpenseCode(sequelize, Sequelize.DataTypes),
  Country: defineCountry(sequelize, Sequelize.DataTypes),
  State: defineState(sequelize, Sequelize.DataTypes),
  City: defineCity(sequelize, Sequelize.DataTypes),
  Team: defineTeam(sequelize, Sequelize.DataTypes),
  TeamMember: defineTeamMember(sequelize, Sequelize.DataTypes),
  InterviewType: defineInterviewType(sequelize, Sequelize.DataTypes),
  Supplier: defineSupplier(sequelize, Sequelize.DataTypes),
  Unit: defineUnit(sequelize, Sequelize.DataTypes),
  Client: defineClient(sequelize, Sequelize.DataTypes),
  ExpensesDetail: defineExpensesDetail(sequelize, Sequelize.DataTypes),
  Document: defineDocument(sequelize, Sequelize.DataTypes),
  DocumentUsers: defineDocumentUsers(sequelize, Sequelize.DataTypes),
  DocumentComments: defineDocumentComments(sequelize, Sequelize.DataTypes),
  PolicyDocument: definePolicyDocument(sequelize, Sequelize.DataTypes),
  CompanyPay: defineCompanyPay(sequelize, Sequelize.DataTypes),
  CompanyModule: defineCompanyModule(sequelize, Sequelize.DataTypes),
  EmployeeDSR: defineEmployeeDSR(sequelize, Sequelize.DataTypes),
  EmployeeModule: defineEmployeeModule(sequelize, Sequelize.DataTypes),
  ModulePrice: defineModulePrice(sequelize, Sequelize.DataTypes),
  Letter: defineLetter(sequelize, Sequelize.DataTypes),
  Department: defineDepartment(sequelize, Sequelize.DataTypes),
  DesignationLabel: defineDesignationLabel(sequelize, Sequelize.DataTypes),
  DesignationMaster: defineDesignationMaster(sequelize, Sequelize.DataTypes),
  CategoryMaster: defineCategoryMaster(sequelize, Sequelize.DataTypes),
  PriorityMaster: definePriorityMaster(sequelize, Sequelize.DataTypes),
  EmployeeEducationDetail: defineEmployeeEducationDetail(sequelize, Sequelize.DataTypes),
  EmployeePersonalDetail: defineEmployeePersonalDetail(sequelize, Sequelize.DataTypes),
  EmployeeLanguageDetail: defineEmployeeLanguageDetail(sequelize, Sequelize.DataTypes),
  Project: defineProject(sequelize, Sequelize.DataTypes),
  ProjectDetail: defineProjectDetail(sequelize, Sequelize.DataTypes),
  ProjectDocuments: defineProjectDocuments(sequelize, Sequelize.DataTypes),
  TaskDocuments: defineTaskDocuments(sequelize, Sequelize.DataTypes),
  TaskDetailDocuments: defineTaskDetailDocuments(sequelize, Sequelize.DataTypes),
  Payment: definePayment(sequelize, Sequelize.DataTypes),
  NotificationMaster: defineNotificationMaster(sequelize, Sequelize.DataTypes),
  Holiday: defineHoliday(sequelize, Sequelize.DataTypes),
  Loan: defineLoan(sequelize, Sequelize.DataTypes),
  LoanGenerate: defineLoanGenerate(sequelize, Sequelize.DataTypes),
  LoanEMIDetail: defineLoanEMIDetail(sequelize, Sequelize.DataTypes),
  EmailTemplate: defineEmailTemplate(sequelize, Sequelize.DataTypes),
  Attendance: defineAttendance(sequelize, Sequelize.DataTypes),
  LanguageMaster: defineLanguageMaster(sequelize, Sequelize.DataTypes),
  AwardMaster: defineAwardMaster(sequelize, Sequelize.DataTypes),
  EmployeeAward: defineEmployeeAward(sequelize, Sequelize.DataTypes),
  ScreenCapture: defineScreenCapture(sequelize, Sequelize.DataTypes),
  ChatReactEmoji: defineChatReactEmoji(sequelize, Sequelize.DataTypes),
  EmailHistory: defineEmailHistory(sequelize, Sequelize.DataTypes),
  FormHistory: defineFormHistory(sequelize, Sequelize.DataTypes),
  LoginHistory: defineLoginHistory(sequelize, Sequelize.DataTypes),
  GroupMemberHistoryMaster: defineGroupMemberHistoryMaster(sequelize, Sequelize.DataTypes),
  ChatMessage: defineChatMessage(sequelize, Sequelize.DataTypes),
  FormMaster: defineFormMaster(sequelize, Sequelize.DataTypes),
  FormAccess: defineFormAccess(sequelize, Sequelize.DataTypes),
};

Object.values(models)
  .filter((model) => typeof model.associate === "function")
  .forEach((model) => model.associate(models));

module.exports = { sequelize, ...models };
