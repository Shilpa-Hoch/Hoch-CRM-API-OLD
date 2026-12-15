const {
  CategoryMaster,
  PriorityMaster,
  LeaveTypeMaster,
  DesignationLabel,
  LanguageMaster,
  InterviewType,
  AwardMaster,
  DesignationMaster,
  PerformanceMaster,
  SalaryCreditMaster,
  SalaryDebitMaster,
  OtherAllowanceMaster,
  SampleTemplate,
  EmailTemplate,
  EmailNotification,
  CronSetting, // Add your DesignationLabel model here
} = require("../config/database");
const { addErrorHandling } = require("./errorHandling");

const categories = [
  { name: "Web Development" },
  { name: "Software Development" },
  { name: "App Development" },
  { name: "Digital Marketing" },
  { name: "Project Management" },
  { name: "UX/UI Design" },
  { name: "Backend Development" },
  { name: "Frontend Development" },
  { name: "Testing" },
];

const priorities = [{ name: "High" }, { name: "Medium" }, { name: "Low" }];

// Define leave types with default status and isLateLeaveMinusInSalary
const leaveTypes = [
  { name: "Sick Leave", days: "" },
  { name: "Casual Leave", days: "" },
  { name: "Paid Leave", days: "" },
  { name: "Unpaid Leave", days: "" },
];

// Define designation labels
const designationLabels = [
  { refLabelId: 1, name: "Chief Technology Officer" },
  { refLabelId: 2, name: "Project Manager" },
  { refLabelId: 3, name: "Team Lead" },
  { refLabelId: 4, name: "Software Engineer" },
  { refLabelId: 5, name: "QA Engineer" },
  { refLabelId: 6, name: "Designer" },
  { refLabelId: 7, name: "HR" },
];

//Define Technology/language
const languages = [
  { name: "Java" },
  { name: "PHP" },
  { name: "HTML" },
  { name: "CSS" },
  { name: "Python" },
  { name: "JavaScript" },
  { name: "Node" },
  { name: "React" },
  { name: "Project Management" },
  { name: "Team Leading" },
  { name: "Communication Skills" },
  { name: "Recruitment" },
];

// Define interview types
const interviewTypes = [
  { interviewType: "HR Round" },
  { interviewType: "Technical Interview" },
  { interviewType: "Practical Interview" },
  { interviewType: "Final Round" },
];

// Define awards master
const awards = [
  { name: "Employee of the Month" },
  { name: "Employee of the Year" },
  { name: "Leadership Award" },
  { name: "Long Service Award" },
];

// Define designation master data with designationLabelId and name
const designationsMasters = [
  { refLabelId: 1, name: "Chief Technology Officer (CTO)" },
  { refLabelId: 2, name: "Project Manager" },
  { refLabelId: 4, name: "Backend Developer" },
  { refLabelId: 5, name: "QA" },
  { refLabelId: 6, name: "Graphic Designer" },
  { refLabelId: 6, name: "Web Designer" },
  { refLabelId: 7, name: "HR" },
];

// Define performance master data
const performanceData = [
  { kra: "Technical Skills", kpi: 10, order: 1, role: "employee" },
  { kra: "Quality of Work", kpi: 5, order: 2, role: "employee" },
  { kra: "Productivity", kpi: 5, order: 3, role: "employee" },
  { kra: "Team Collaboration", kpi: 5, order: 4, role: "employee" },
  { kra: "Initiative and Innovation", kpi: 5, order: 5, role: "employee" },
  { kra: "Adaptability", kpi: 5, order: 6, role: "employee" },
  { kra: "Problem Resolution", kpi: 5, order: 7, role: "employee" },
  { kra: "Leadership", kpi: 5, order: 8, role: "employee" },
  { kra: "Professionalism", kpi: 5, order: 9, role: "employee" },
  { kra: "Career Aspirations", kpi: 5, order: 10, role: "employee" },
  {
    kra: "Provide assistance with office personnel tasks",
    kpi: 5,
    order: 11,
    role: "hr",
  },
  {
    kra: "Maintain punctuality in office arrival and departure times",
    kpi: 5,
    order: 12,
    role: "hr",
  },
  {
    kra: "Willingness / Acceptance or open for any work",
    kpi: 5,
    order: 13,
    role: "hr",
  },
  {
    kra: "Attend every event with unwavering dedication and consistently contribute extra effort",
    kpi: 5,
    order: 14,
    role: "hr",
  },
  {
    kra: "Adherence to all policies is expected or not",
    kpi: 5,
    order: 15,
    role: "hr",
  },
  {
    kra: "Implementing a mobile usage policy effectively mitigates unnecessary mobile device use",
    kpi: 5,
    order: 16,
    role: "hr",
  },
  {
    kra: "Enhancing communication proficiency through self-directed learning",
    kpi: 5,
    order: 17,
    role: "hr",
  },
  { kra: "Punctuality", kpi: 5, order: 18, role: "calculation" },
  { kra: "Leave & Attendance", kpi: 5, order: 19, role: "calculation" },
];

//define salary credit data
const salaryCredits = [
  { name: "Basic", percentage: 60 },
  { name: "Medical Allowance", percentage: 10 },
  { name: "HRA", percentage: 15 },
  { name: "Convince Allowance", percentage: 10 },
  { name: "Other", percentage: 5 },
];
//define salary Debit data
const salaryDebits = [
  { name: "EPF", percentage: 10, amount: null },
  { name: "Professional Tax", percentage: null, amount: 200 },
  { name: "Loan Installment", percentage: 30, amount: null },
  { name: "ESI/Health Insurance", percentage: 20, amount: null },
];

// Function to insert other allowances

const otherAllowances = [
  { name: "Travel Allowance" },
  { name: "Communication Allowance" },
  { name: "Housing Allowance" },
  { name: "Food Allowance" },
];

//define all Cron setting

const cronSettings = [
  {
    name: "Auto leave approve",
    isCompanyCron: true,
    cronTime: "0 8 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "Automatically approve yesterday's leave if the approval status is still pending.",
  },
  {
    name: "Add DSR leave",
    isCompanyCron: true,
    cronTime: "5 8 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "If an employee's DSR is pending or their DSR hours do not align with the expected working hours, a leave should be assigned.",
  },
  {
    name: "Add attendance leave",
    isCompanyCron: true,
    cronTime: "10 8 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "If an employee has punched in but their working hours do not match the expected working hours, a leave should be assigned.",
  },
  {
    name: "Add absent leave",
    isCompanyCron: true,
    cronTime: "15 8 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "Assign leave if no holiday or non-working day is recorded and no punch-in time is found for the user.",
  },
  {
    name: "Add late mark",
    isCompanyCron: true,
    cronTime: "20 8 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "Mark the user as late if they punch in after their start time plus the grace period. Additionally, assign a late mark leave if the user's late marks exceed the limit set by the company.",
  },
  {
    name: "Auto logout",
    isCompanyCron: true,
    cronTime: "25 8 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "If a user's logout time is not found, meaning they forgot to punch out, set the logout time based on their working hours calculated from the punch-in time.",
  },
  {
    name: "Screen capture notification",
    isCompanyCron: true,
    cronTime: "0/5 * * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description: `Send a "Screen Capture Stopped" email to the user and admin as per the company's settings.`,
  },
  {
    name: "Set random password for admin",
    isCompanyCron: true,
    cronTime: "0 22 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "Change the admin's password daily, set a random password, and send an email notification.",
  },
  {
    name: "Generate salary",
    isCompanyCron: true,
    cronTime: "0 9 1 * *",
    monthly: true,
    daily: false,
    activeStatus: true,
    description: "Generate the employee's salary.",
  },
  {
    name: "Set random password for all users",
    isCompanyCron: true,
    cronTime: "5 22 * * *",
    monthly: false,
    daily: true,
    activeStatus: true,
    description:
      "Change the all users password daily, set a random password, and send an email notification.",
  },
];

// Function to insert categories
const insertCategories = async (companyId, req) => {
  try {
    const addData = categories.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await CategoryMaster.bulkCreate(addData);
    console.log("Categories inserted successfully.");
  } catch (error) {
    console.error("Error inserting categories:", error);
  }
};

// Function to insert priorities
const insertPriorities = async (companyId, req) => {
  try {
    const addData = priorities.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await PriorityMaster.bulkCreate(addData);
    console.log("Priorities inserted successfully.");
  } catch (error) {
    console.error("Error inserting priorities:", error);
  }
};

// Function to insert leave types
const insertLeaveTypes = async (companyId, req) => {
  try {
    const addData = leaveTypes.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      val.status = true; // Default status
      val.isLateLeaveMinusInSalary = false; // Default isLateLeaveMinusInSalary
      return val;
    });
    await LeaveTypeMaster.bulkCreate(addData);
    console.log("Leave types inserted successfully.");
  } catch (error) {
    console.error("Error inserting leave types:", error);
  }
};

// Function to insert designation labels
module.exports.insertDesignationLabels = async (companyId, req) => {
  try {
    const addData = designationLabels.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId || 1;
      val.companyId = companyId;
      return val;
    });
    console.log("addData : ", addData);
    await DesignationLabel.bulkCreate(addData);
    console.log("Designation labels inserted successfully.");
  } catch (error) {
    console.error("Error inserting designation labels:", error);
  }
};

// Function to insert languages
const insertLanguages = async (companyId, req) => {
  try {
    const addData = languages.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await LanguageMaster.bulkCreate(addData);
    console.log("Languages inserted successfully.");
  } catch (error) {
    console.error("Error inserting languages:", error);
  }
};

// Function to insert interview types
const insertInterviewTypes = async (companyId, req) => {
  try {
    const addData = interviewTypes.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;

      return val;
    });
    await InterviewType.bulkCreate(addData);
    console.log("Interview types inserted successfully.");
  } catch (error) {
    console.error("Error inserting interview types:", error);
  }
};

// Function to insert awards
const insertAwards = async (companyId, req) => {
  try {
    const addData = awards.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await AwardMaster.bulkCreate(addData);
    console.log("Awards inserted successfully.");
  } catch (error) {
    console.error("Error inserting awards:", error);
  }
};

// Function to insert awards
module.exports.insertDesignationMasters = async (companyId, req) => {
  try {
    // const addData = designationsMasters.map((val) => {
    //   val.createdBy = val.updatedBy = req?.user?.userId;
    //   val.companyId = companyId;
    //   return val;
    // });
    let addData = [];
    for (const val of designationsMasters) {
      const designationLabel = await DesignationLabel.findOne({
        where: { refLabelId: val?.refLabelId, companyId: companyId },
      });
      val.designationLabelId = designationLabel.designationLabelId;
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;

      addData.push(val);
    }
    console.log("addData : ", addData);
    await DesignationMaster.bulkCreate(addData);
    console.log("Designations master inserted successfully.");
  } catch (error) {
    console.error("Error inserting Designations master:", error);
  }
};

// Function to insert insertPerformanceMasters
const insertPerformanceMasters = async (companyId, req) => {
  try {
    const addData = performanceData.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await PerformanceMaster.bulkCreate(addData);
    console.log("Performance master inserted successfully.");
  } catch (error) {
    console.error("Error inserting Performance master :", error);
  }
};

// Function to insert salary credit masters
const insertSalaryCreditMasters = async (companyId, req) => {
  try {
    const addData = salaryCredits.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await SalaryCreditMaster.bulkCreate(addData);
    console.log("Salary Credit inserted successfully.");
  } catch (error) {
    console.error("Error inserting Salary Credit :", error);
  }
};

// Function to insert salary debit masters
const insertSalaryDebitMasters = async (companyId, req) => {
  try {
    const addData = salaryDebits.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await SalaryDebitMaster.bulkCreate(addData);
    console.log("Salary Debit inserted successfully.");
  } catch (error) {
    console.error("Error inserting Salary Debit :", error);
  }
};

// Function to insert other Allowances masters
const insertOtherAllowanceMasters = async (companyId, req) => {
  try {
    const addData = otherAllowances.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await OtherAllowanceMaster.bulkCreate(addData);
    console.log("Other allowance inserted successfully.");
  } catch (error) {
    console.error("Error inserting Other allowance :", error);
  }
};

// Function to insert Email Templates
const insertEmailTemplates = async (companyId, req) => {
  try {
    const masterTemplate = await SampleTemplate.findAll({
      where: {
        isEmailMasterTemplate: true,
        isCrmManageNotification: false,
        isActive: true,
        status: true,
      },
    });
    const addData = masterTemplate.map((val) => {
      let data = val?.dataValues;
      delete data.id;
      delete data.createdAt;
      delete data.updatedAt;
      data.templateId = data.emailNotificationId;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = companyId;
      return data;
    });
    await EmailTemplate.bulkCreate(addData);
    console.log("Email template inserted successfully.");
  } catch (error) {
    console.error("Error inserting Email template :", error);
  }
};

// Function to insert Email Notification
const insertEmailNotification = async (companyId, req) => {
  try {
    const masterTemplate = await SampleTemplate.findAll({
      where: {
        isEmailMasterTemplate: false,
        isCrmManageNotification: false,
        isActive: true,
        status: true,
      },
    });
    const addData = masterTemplate.map((val) => {
      let data = val?.dataValues;
      delete data.id;
      delete data.createdAt;
      delete data.updatedAt;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = companyId;
      return data;
    });
    await EmailNotification.bulkCreate(addData);
    console.log("Email notification inserted successfully.");
  } catch (error) {
    console.error("Error inserting Email notification :", error);
  }
};

// Function to insert cron setting
const insertCronSetting = async (companyId, req) => {
  try {
    const addData = cronSettings.map((val) => {
      val.createdBy = val.updatedBy = req?.user?.userId;
      val.companyId = companyId;
      return val;
    });
    await CronSetting.bulkCreate(addData);
    console.log("cron setting inserted successfully.");
  } catch (error) {
    console.error("Error inserting categories:", error);
  }
};

// Sync master data function
module.exports.syncMasterData = async (companyId, req) => {
  try {
    await insertCategories(companyId, req);
    await insertPriorities(companyId, req);
    await insertLeaveTypes(companyId, req);
    await this.insertDesignationLabels(companyId, req);
    await insertLanguages(companyId, req);
    await insertInterviewTypes(companyId, req);
    await insertAwards(companyId, req);
    await this.insertDesignationMasters(companyId, req);
    await insertPerformanceMasters(companyId, req);
    await insertSalaryCreditMasters(companyId, req);
    await insertSalaryDebitMasters(companyId, req);
    await insertOtherAllowanceMasters(companyId, req);
    await insertEmailTemplates(companyId, req);
    await insertEmailNotification(companyId, req);
    await insertCronSetting(companyId, req);
  } catch (error) {
    console.error("Error syncing master data:", error);
    let newErr = addErrorHandling(req, error);
  }
};
