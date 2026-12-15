const { Op } = require("sequelize");
const { sendMail, replacePlaceholders } = require("../../common/sendMail");
const {
  DesignationMaster,
  Employee,
  EmployeeBankDetail,
  EmployeeEducationDetail,
  EmployeeExperienceDetail,
  EmployeePersonalDetail,
  User,
  Department,
  EmployeeLanguageDetail,
  LanguageMaster,
  EmailTemplate,
  sequelize,
  EmployeeWorkDetail,
  SampleTemplate,
  EmailNotification,
  Company,
  EmployeeDocument,
} = require("../../config/database");
const bcrypt = require("bcrypt");
const { addErrorHandling } = require("../../common/errorHandling");
const { addNotification } = require("../notification/notificationController");
const moment = require("moment/moment");
const { autoDeleteLeave } = require("../../common/addAbsentLeaveCron");
const { getIpAddress } = require("../../common/getIpV4Address");

module.exports.getEmployees = async (req, res) => {
  try {
    const page = parseInt(req.query.page);
    const pageSize = parseInt(req.query.pageSize);
    const search = req?.query?.search;
    const offset = (page - 1) * pageSize;
    const companyId = req.user?.companyId;

    // Count total number of records matching the search and company ID
    const count = await Employee.count({
      where: {
        status: true,
        [Op.or]: [{ firstName: { [Op.like]: "%" + search + "%" } }, { lastName: { [Op.like]: "%" + search + "%" } }],
        companyId: req?.user?.companyId,
      },
    });

    // Fetch employee data with aggregation
    const employees = await sequelize.query(
      `
      SELECT
        employeeId,
        userId,
        firstName,
        lastName,
        email,
        mobileNo,
        profileImage,
        isActive,
        isResign,
        resignationDate,
        designationname,
        designationLabelId,
        degree,
        GROUP_CONCAT(DISTINCT startDate ORDER BY startDate SEPARATOR ',') AS startDates,
        GROUP_CONCAT(DISTINCT endDate ORDER BY endDate SEPARATOR ',') AS endDates,
        MAX(CASE WHEN taskStatus = 'assigned' THEN taskCount ELSE 0 END) AS assignedcount,
        MAX(CASE WHEN taskStatus = 'assigned' THEN totalDays ELSE 0 END) AS assignedDay,
        MAX(CASE WHEN taskStatus = 'completed' THEN taskCount ELSE 0 END) AS completedcount,
        MAX(CASE WHEN taskStatus = 'completed' THEN totalDays ELSE 0 END) AS completedDay,
        MAX(CASE WHEN taskStatus = 'inProgress' THEN taskCount ELSE 0 END) AS inProgresscount,
        MAX(CASE WHEN taskStatus = 'inProgress' THEN totalDays ELSE 0 END) AS inProgressDay,
        MAX(CASE WHEN taskStatus = 'pending' THEN taskCount ELSE 0 END) AS pendingcount,
        MAX(CASE WHEN taskStatus = 'pending' THEN totalDays ELSE 0 END) AS pendingDay
      FROM (
        SELECT
          e.employeeId,
          e.userId,
          e.firstName,
          e.lastName,
          e.email,
          e.mobileNo,
          e.profileImage,
          e.resignationDate,
          e.isResign,
          e.isActive,
          d.name AS designationname,
          d.designationLabelId,
          ed.degree,
          ee.startDate,
          ee.endDate,
          CASE 
            WHEN td.taskStatus = 'assigned' THEN 'completed' 
            ELSE td.taskStatus 
          END AS taskStatus,
          COUNT(td.taskId) AS taskCount,
         SUM(DATEDIFF(tsk.endDate, tsk.startDate) + 1) AS totalDays
        FROM Employees e
        INNER JOIN DesignationMasters d ON e.designationId = d.designationId
        LEFT JOIN EmployeeEducationDetails ed ON e.employeeId = ed.employeeId
          AND ed.id IN (
            SELECT MAX(id)
            FROM EmployeeEducationDetails edd
            WHERE edd.employeeId = e.employeeId
          )
        LEFT JOIN EmployeeExperienceDetails ee ON e.employeeId = ee.employeeId
        LEFT JOIN TaskDetails td ON e.userId = td.userId
          AND (td.userid, td.taskId, td.taskDetailId) IN (
            SELECT tdd.userid, tdd.taskId, MAX(tdd.taskDetailId) 
            FROM TaskDetails tdd 
            WHERE tdd.userId = td.userId 
            AND (
              (d.designationLabelId = 5 AND tdd.taskStatus != 'assigned') 
              OR (d.designationLabelId != 5)
            ) 
            GROUP BY tdd.userid, tdd.taskId
          )
        LEFT JOIN Tasks tsk ON td.taskId = tsk.taskId
        WHERE (:search IS NULL OR :search = '' OR CONCAT(e.firstName, ' ', e.lastName) LIKE CONCAT('%', :search, '%'))
        AND e.companyId = :companyId
        GROUP BY 
          e.employeeId,
          e.userId, 
          e.firstName, 
          e.lastName, 
          e.profileImage, 
          e.isActive, 
          e.resignationDate,
          e.isResign,
          d.name, 
          d.designationLabelId, 
          ed.degree, 
          td.taskStatus,
          ee.startDate, 
          ee.endDate
      ) a
      GROUP BY 
        employeeId,
        userId, 
        firstName, 
        lastName, 
        profileImage, 
        isActive, 
        resignationDate,
        isResign,
        designationname, 
        designationLabelId, 
        degree
      ORDER BY 
        a.userId DESC
      LIMIT :pageSize
      OFFSET :offset;
    `,
      {
        type: sequelize.QueryTypes.SELECT,
        replacements: {
          pageSize,
          offset,
          search,
          companyId,
        },
      }
    );

    // Respond with the data and metadata
    return res.status(200).json({
      status: 200,
      page,
      pageSize,
      data: employees,
      count,
    });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllEmployees = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "employeeId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const employees = await Employee.findAll({
      where: {
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: employees });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmployeeLastWorkingDate = async (req, res) => {
  try {
    const userId = req?.params?.userId;
    const employee = await Employee.findOne({
      where: {
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
        userId: userId,
      },
      attributes: ["isResign", "resignationDate", "joiningDate"],
    });

    return res.status(200).json({ status: 200, data: employee });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEmployee = async (req, res) => {
  try {
    const employeeId = req.params.id;
    let employee = await Employee.findOne({
      where: {
        employeeId: employeeId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["userId", "isChatbotAssistance"],
        },
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: DesignationMaster,
          as: "designation",
          attributes: ["name"],
        },
        {
          model: Department,
          as: "department",
          attributes: ["name"],
        },
        {
          model: EmployeePersonalDetail,
          as: "personalInformation",
          attributes: ["nationality", "religion", "maritalStatus", "passportNumber", "emergencyContactNo", "birthDate", "id"],
        },
        {
          model: EmployeeWorkDetail,
          as: "workDetail",
          attributes: ["employeeWorkId", "isShiftEndNextDay", "isSandwichLeave", "workingHr", "shiftStartTime", "graceTime", "monthlyLateMarkAllow", "breakHr", "isLateMark"],
        },
        {
          model: EmployeeBankDetail,
          as: "bankDetails",
          attributes: ["bankName", "accountNo", "ifscCode", "panNo", "upiId", "bankDocument", "bankHolderName", "adharCardBack", "adharCardFront", "panCard", "id"],
        },
        {
          model: EmployeeEducationDetail,
          as: "educationData",
          attributes: ["qualification", "degree", "collegeName", "percentage", "passingYear", "university", "certificate", "id"],
        },
        {
          model: EmployeeExperienceDetail,
          as: "experienceData",
          attributes: ["companyName", "designation", "startDate", "endDate", "id", "certificate"],
        },
        {
          model: EmployeeDocument,
          as: "documentData",
          attributes: ["employeeDocumentId", "name", "document"],
          where: {
            status: true,
          },
          required: false,
        },
        {
          model: EmployeeLanguageDetail,
          as: "employeeLanguageDetail",
          attributes: ["languageId"],
          include: [
            {
              model: LanguageMaster,
              as: "languageDetail",
              attributes: ["name", "languageId"],
            },
          ],
        },
      ],
    });

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: employee,
      });
    }
  } catch (error) {
    console.error("Error get employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createEmployee = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.firstName && data.email && data.password)) {
      return res.status(400).send({ error: "Enter required data" });
    }

    const checkAlreadyExists = await User.findOne({
      where: {
        [Op.or]: [{ email: data.email }, { mobileNo: data.mobileNo }],
        status: true,
        // companyId: req?.user?.companyId,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Mobile/Email is already registered." });
    }

    if (req?.files?.profileImage?.length) {
      data.profileImage = req.files.profileImage[0].location;
    }
    data.createdBy = data.updatedBy = req.user.userId;
    data.companyId = req.user.companyId;
    let encryptedPassword = await bcrypt.hash(data.password, 10);
    data.accessToken = data?.password;
    data.password = encryptedPassword;
    data.userType = "employee";

    const newUser = await User.create(data);

    data.userId = newUser.userId;

    const newEmployee = await Employee.create(data);

    if (data?.bankName || data?.accountNo || data?.ifscCode || data?.panNo || data?.upiId) {
      let bankObj = {};

      if (req?.files?.bankDocument?.length) {
        bankObj.bankDocument = req.files.bankDocument[0].location;
      }
      if (req?.files?.adharCardFront?.length) {
        bankObj.adharCardFront = req.files.adharCardFront[0].location;
      }
      if (req?.files?.adharCardBack?.length) {
        bankObj.adharCardBack = req.files.adharCardBack[0].location;
      }
      if (req?.files?.panCard?.length) {
        bankObj.panCard = req.files.panCard[0].location;
      }
      bankObj.employeeId = newEmployee.employeeId;
      bankObj.bankHolderName = data?.bankHolderName || "";
      bankObj.bankName = data?.bankName || "";
      bankObj.accountNo = data?.accountNo || "";
      bankObj.ifscCode = data?.ifscCode || "";
      bankObj.panNo = data?.panNo || "";
      bankObj.upiId = data?.upiId || "";
      bankObj.createdBy = bankObj.updatedBy = req?.user?.userId;
      bankObj.companyId = req?.user?.companyId;
      const newEmployeeBankDetail = await EmployeeBankDetail.create(bankObj);
    }

    if (data?.nationality || data?.religion || data?.maritalStatus || data?.passportNumber || data?.emergencyContactNo || data?.birthDate) {
      let personalDetailObj = {};

      personalDetailObj.employeeId = newEmployee.employeeId;
      personalDetailObj.nationality = data?.nationality || "";
      personalDetailObj.religion = data?.religion || "";
      personalDetailObj.maritalStatus = data?.maritalStatus || "";
      personalDetailObj.passportNumber = data?.passportNumber || "";
      personalDetailObj.emergencyContactNo = data?.emergencyContactNo || "";
      personalDetailObj.birthDate = data?.birthDate || "";

      personalDetailObj.createdBy = personalDetailObj.updatedBy = req?.user?.userId;
      personalDetailObj.companyId = req?.user?.companyId;
      const newEmployeePersonalDetail = await EmployeePersonalDetail.create(personalDetailObj);
    }
    if (
      data?.isShiftEndNextDay ||
      data?.isSandwichLeave ||
      data?.workingHr ||
      data?.shiftStartTime ||
      data?.breakHr ||
      data?.graceTime ||
      data?.monthlyLateMarkAllow ||
      data?.isLateMark
    ) {
      let workDetailObj = {};

      workDetailObj.employeeId = newEmployee.employeeId;
      workDetailObj.userId = newEmployee.userId;
      workDetailObj.isShiftEndNextDay = data?.isShiftEndNextDay || "";
      workDetailObj.isSandwichLeave = data?.isSandwichLeave || "";
      workDetailObj.workingHr = data?.workingHr || "";
      workDetailObj.shiftStartTime = data?.shiftStartTime || "";
      workDetailObj.graceTime = data?.graceTime || "";
      workDetailObj.breakHr = data?.breakHr || "";
      workDetailObj.isLateMark = data?.isLateMark || "";
      workDetailObj.monthlyLateMarkAllow = data?.monthlyLateMarkAllow || "";
      workDetailObj.createdBy = workDetailObj.updatedBy = req?.user?.userId;
      workDetailObj.companyId = req?.user?.companyId;
      const newData = await EmployeeWorkDetail.create(workDetailObj);
    }
    const expData = JSON.parse(data?.experience);

    if (expData?.length) {
      for (const [index, exp] of expData.entries()) {
        let experienceObj = {};
        if (exp?.companyName !== "" && exp?.designation !== "" && exp?.startDate?.toString() !== "" && exp?.endDate?.toString() !== "") {
          const fieldName = `certificate_${index}`;

          if (req?.files?.[fieldName]?.length) {
            const certificate = req.files[fieldName][0]; // Access the first file in the array

            experienceObj.certificate = certificate?.location;
          }
          experienceObj.employeeId = newEmployee.employeeId;
          experienceObj.companyName = exp?.companyName || "";
          experienceObj.designation = exp?.designation || "";
          experienceObj.startDate = exp?.startDate || "";
          experienceObj.endDate = exp?.endDate || "";

          experienceObj.createdBy = experienceObj.updatedBy = req?.user?.userId;
          experienceObj.companyId = req?.user?.companyId;

          const newEmployeeExperienceDetail = await EmployeeExperienceDetail.create(experienceObj);
        }
      }
    }

    const docData = JSON.parse(data?.employeeDocuments);

    if (docData?.length) {
      for (const [index, doc] of docData.entries()) {
        let documentObj = {};
        if (doc?.name !== "") {
          const fieldName = `document_${index}`;

          if (req?.files?.[fieldName]?.length) {
            const document = req.files[fieldName][0]; // Access the first file in the array
            documentObj.document = document?.location;
          }
          documentObj.employeeId = newEmployee.employeeId;
          documentObj.userId = newEmployee.userId;
          documentObj.name = doc?.name || "";
          documentObj.createdBy = documentObj.updatedBy = req?.user?.userId;
          documentObj.companyId = req?.user?.companyId;

          const newEmployeeDocumentDetail = await EmployeeDocument.create(documentObj);
        }
      }
    }

    const educationData = JSON.parse(data?.education);
    if (educationData?.length) {
      for (const edu of educationData) {
        let educationObj = {};

        if (req?.files?.["10th"]?.length && edu.qualification === "10th") {
          educationObj.certificate = req?.files?.["10th"][0].location;
        }
        if (req?.files?.["12th"]?.length && edu.qualification === "12th") {
          educationObj.certificate = req?.files?.["12th"][0].location;
        }
        if (req?.files?.["Diploma"]?.length && edu.qualification === "Diploma") {
          educationObj.certificate = req?.files?.["Diploma"][0].location;
        }
        if (req?.files?.["Graduation"]?.length && edu.qualification === "Graduation") {
          educationObj.certificate = req?.files?.["Graduation"][0].location;
        }
        if (req?.files?.["Post Graduation"]?.length && edu.qualification === "Post Graduation") {
          educationObj.certificate = req?.files?.["Post Graduation"][0].location;
        }
        educationObj.employeeId = newEmployee.employeeId;

        educationObj.qualification = edu?.qualification || "";
        educationObj.degree = edu?.degree || "";
        educationObj.collegeName = edu?.collegeName || "";
        educationObj.percentage = edu?.percentage || "";
        educationObj.passingYear = edu?.passingYear || "";
        educationObj.university = edu?.university || "";
        educationObj.createdBy = educationObj.updatedBy = req?.user?.userId;
        educationObj.companyId = req?.user?.companyId;
        const newEmployeeEducationeDetail = await EmployeeEducationDetail.create(educationObj);
      }
    }
    const langIDS = data?.languageId?.split(",");
    if (langIDS.length) {
      for (const language of langIDS) {
        let langObj = {};
        langObj.employeeId = newEmployee.employeeId;
        langObj.languageId = language;
        langObj.createdBy = langObj.updatedBy = req?.user?.userId;
        langObj.companyId = req.user.companyId;

        const newEmployeeLanguageDetail = await EmployeeLanguageDetail.create(langObj);
      }
    }
    const companyId = req?.user?.companyId;

    let designationData = await DesignationMaster.findOne({
      where: {
        designationId: newEmployee?.designationId,
        companyId: req?.user?.companyId,
      },
    });

    let departmentData = await Department.findOne({
      where: {
        departmentId: newEmployee?.departmentId,
      },
    });

    let employeeStartTime = await EmployeeWorkDetail.findOne({
      where: {
        employeeId: newEmployee?.employeeId,
      },
    });
    const timezone = req?.user?.companyDetail?.timeZone;

    const replacement = {
      company_logo: req?.user?.companyDetail?.logoImage,
      employee_name: newEmployee?.firstName + " " + newEmployee?.lastName,
      email: newEmployee?.email,
      companyName: req?.user?.companyDetail?.name,
      designation: designationData?.dataValues?.name,
      department_name: departmentData?.dataValues?.name,
      joiningDate: moment(newEmployee?.joiningDate).format("DD/MM/YYYY"),
      office_address: req?.user?.companyDetail?.address,
      employee_start_time: moment(employeeStartTime?.shiftStartTime).tz(timezone).format("hh:mm A"),
    };

    // Send Mail
    await sendEmployeeUpdateMail(req, newEmployee?.email, replacement, "welcome_employee", companyId);

    let userIds = await User.findAll({
      where: {
        [Op.or]: [{ isHr: true }, { isAdmin: true }],
        companyId: req?.user?.companyId,
      },
    });

    if (userIds?.length) {
      for (const userId of userIds) {
        // employee create notfication send
        const notificationReportToObj = {};
        notificationReportToObj.senderId = req?.user?.userId;
        notificationReportToObj.receiverId = userId?.dataValues?.userId;
        notificationReportToObj.link = `/members`;
        notificationReportToObj.description = `Heads up! New member have been added in system by ${req?.user?.firstName} ${req?.user?.lastName}`;
        notificationReportToObj.heading = "New member added";
        notificationReportToObj.priorityId = 2;
        notificationReportToObj.type = "members";
        notificationReportToObj.date = new Date();
        notificationReportToObj.companyId = req?.user?.companyId;
        addNotification(notificationReportToObj, req);
      }
    }

    return res.status(200).json({ status: 200, data: newEmployee });
  } catch (error) {
    console.error("Error creating employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createEmployeeDocument = async (req, res) => {
  const employeeId = req?.params?.id;
  try {
    let data = req.body;

    if (!(data && data.name)) {
      return res.status(400).send({ error: "Enter required data" });
    }

    const checkAlreadyExists = await EmployeeDocument.findOne({
      where: {
        name: data.name,
        status: true,
        employeeId: employeeId,
        companyId: req?.user?.companyId,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Document is already exists." });
    }

    if (data) {
      let employeeDocDetail;
      let documentObj = {};

      if (req?.files?.document?.length) {
        documentObj.document = req.files.document[0].location;
      }

      documentObj.employeeId = employeeId;
      documentObj.name = data?.name || "";
      documentObj.updatedBy = req?.user?.userId;

      documentObj.createdBy = req?.user?.userId;
      documentObj.companyId = req?.user?.companyId;

      employeeDocDetail = await EmployeeDocument.create(documentObj);

      return res.status(200).send({ status: 200, data: employeeDocDetail });
    }
  } catch (error) {
    console.error("Error creating employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployee = async (req, res) => {
  try {
    const employeeId = req.params.id;
    let data = req.body;

    if (!(data && data.firstName && data.email && data.password)) {
      return res.status(400).send({ error: "Enter required data" });
    }

    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (req?.files?.profileImage?.length) {
        data.profileImage = req.files.profileImage[0].location;
      }
      data.updatedBy = req.user.userId;
      let encryptedPassword = await bcrypt.hash(data.password, 10);
      data.password = encryptedPassword;

      const updatedUser = await User.update(data, {
        where: {
          userId: employee.userId,
        },
      });

      const updated = await Employee.update(data, {
        where: { employeeId: employeeId },
      }).then(() => {
        return Employee.findByPk(employeeId);
      });

      if (data?.bankName || data?.accountNo || data?.ifscCode || data?.panNo || data?.upiId) {
        let bankObj = {};

        if (req?.files?.bankDocument?.length) {
          bankObj.bankDocument = req.files.bankDocument[0].location;
        }

        if (req?.files?.adharCardFront?.length) {
          bankObj.adharCardFront = req.files.adharCardFront[0].location;
        }
        if (req?.files?.adharCardBack?.length) {
          bankObj.adharCardBack = req.files.adharCardBack[0].location;
        }
        if (req?.files?.panCard?.length) {
          bankObj.panCard = req.files.panCard[0].location;
        }
        bankObj.employeeId = employeeId;
        bankObj.bankName = data?.bankName || "";
        bankObj.accountNo = data?.accountNo || "";
        bankObj.ifscCode = data?.ifscCode || "";
        bankObj.panNo = data?.panNo || "";
        bankObj.upiId = data?.upiId || "";
        bankObj.createdBy = bankObj.updatedBy = req?.user?.userId;
        bankObj.companyId = req?.user?.companyId;
        const newEmployeeBankDetail = await EmployeeBankDetail.update(bankObj, {
          where: {
            employeeId: employeeId,
          },
        });
      }

      if (data?.nationality || data?.religion || data?.maritalStatus || data?.passportNumber || data?.emergencyContactNo) {
        let personalDetailObj = {};

        personalDetailObj.employeeId = employeeId;
        personalDetailObj.nationality = data?.nationality || "";
        personalDetailObj.religion = data?.religion || "";
        personalDetailObj.maritalStatus = data?.maritalStatus || "";
        personalDetailObj.passportNumber = data?.passportNumber || "";
        personalDetailObj.emergencyContactNo = data?.emergencyContactNo || "";

        personalDetailObj.createdBy = personalDetailObj.updatedBy = req?.user?.userId;
        personalDetailObj.companyId = req?.user?.companyId;

        const newEmployeePersonalDetail = await EmployeePersonalDetail.update(personalDetailObj, {
          where: {
            employeeId: employeeId,
          },
        });
      }

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.removeEmployeeProfileImage = async (req, res) => {
  try {
    const employeeId = req.params.id;
    let data = req.body;

    data.profileImage = null;
    data.updatedBy = req.user.userId;

    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    }

    const updatedUser = await User.update(data, {
      where: {
        userId: employee.userId,
      },
    });

    const updated = await Employee.update(data, {
      where: { employeeId: employeeId },
    }).then(() => {
      return Employee.findByPk(employeeId);
    });

    return res.status(200).send({
      status: 200,
      data: updated,
    });
  } catch (error) {
    console.error("Error update employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeePersonalInformation = async (req, res) => {
  try {
    const employeeId = req.params.id;

    let data = req.body;
    const personalDetailId = data?.personalDetailId;
    const companyId = req?.user?.companyId;

    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (data?.nationality || data?.religion || data?.maritalStatus || data?.passportNumber || data?.emergencyContactNo || data?.birthDate) {
        let personalDetailObj = {};

        personalDetailObj.employeeId = employeeId;
        personalDetailObj.nationality = data?.nationality || "";
        personalDetailObj.religion = data?.religion || "";
        personalDetailObj.maritalStatus = data?.maritalStatus || "";
        personalDetailObj.passportNumber = data?.passportNumber || "";
        personalDetailObj.emergencyContactNo = data?.emergencyContactNo || "";
        personalDetailObj.birthDate = data?.birthDate || "";

        if (personalDetailId) {
          personalDetailObj.updatedBy = req?.user?.userId;
          const updated = await EmployeePersonalDetail.update(personalDetailObj, {
            where: {
              employeeId: employeeId,
              id: personalDetailId,
            },
          }).then(() => {
            return EmployeePersonalDetail.findByPk(personalDetailId);
          });

          const replacement = {
            company_logo: req?.user?.companyDetail?.logoImage,
            employee_name: employee?.firstName + " " + employee?.lastName,
          };

          await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);
          return res.status(200).send({ status: 200, data: updated });
        } else {
          personalDetailObj.createdBy = personalDetailObj.updatedBy = req?.user?.userId;
          personalDetailObj.companyId = req?.user?.companyId;
          const newEmployeePersonalDetail = await EmployeePersonalDetail.create(personalDetailObj);
          const replacement = {
            company_logo: req?.user?.companyDetail?.logoImage,
            company_name: req?.user?.companyDetail?.name,
            company_mail: req?.user?.companyDetail?.email,
            employee_name: employee?.firstName + " " + employee?.lastName,
          };
          await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);
          return res.status(200).send({ status: 200, data: newEmployeePersonalDetail });
        }
      }
    }
  } catch (error) {
    console.error("Error update employee personal information:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeWorkDetail = async (req, res) => {
  try {
    const employeeId = req.params.id;

    let data = req.body;
    const employeeWorkId = data?.employeeWorkId;
    const companyId = req?.user?.companyId;

    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (
        data?.isShiftEndNextDay ||
        data?.isSandwichLeave ||
        data?.workingHr ||
        data?.shiftStartTime ||
        data?.graceTime ||
        data?.breakHr ||
        data?.monthlyLateMarkAllow ||
        data?.isLateMark
      ) {
        let workDetailObj = {};

        workDetailObj.employeeId = employeeId;
        workDetailObj.isShiftEndNextDay = data?.isShiftEndNextDay || "";
        workDetailObj.isSandwichLeave = data?.isSandwichLeave || "";
        workDetailObj.workingHr = data?.workingHr || "";
        workDetailObj.shiftStartTime = data?.shiftStartTime || "";
        workDetailObj.graceTime = data?.graceTime || "";
        workDetailObj.breakHr = data?.breakHr || "";
        workDetailObj.isLateMark = data?.isLateMark || "";
        workDetailObj.monthlyLateMarkAllow = data?.monthlyLateMarkAllow || "";

        if (employeeWorkId) {
          workDetailObj.updatedBy = req?.user?.userId;
          const updated = await EmployeeWorkDetail.update(workDetailObj, {
            where: {
              employeeId: employeeId,
              employeeWorkId: employeeWorkId,
            },
          }).then(() => {
            return EmployeeWorkDetail.findByPk(employeeWorkId);
          });
          // sendEmployeeUpdateMail(
          //   {
          //     firstName: employee?.firstName,
          //     lastName: employee?.lastName,
          //     email: employee?.email,
          //   },
          //   "employee_update",
          //   companyId
          // );
          return res.status(200).send({ status: 200, data: updated });
        } else {
          workDetailObj.userId = employee.userId;
          workDetailObj.employeeId = employee.employeeId;
          workDetailObj.createdBy = workDetailObj.updatedBy = req?.user?.userId;
          workDetailObj.companyId = req?.user?.companyId;
          const newData = await EmployeeWorkDetail.create(workDetailObj);
          // sendEmployeeUpdateMail(
          //   {
          //     firstName: employee?.firstName,
          //     lastName: employee?.lastName,
          //     email: employee?.email,
          //   },
          //   "employee_update",
          //   companyId
          // );
          return res.status(200).send({ status: 200, data: newData });
        }
      }
    }
  } catch (error) {
    console.error("Error update employee work information:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeBankInformation = async (req, res) => {
  try {
    const employeeId = req.params.id;

    let data = req.body;
    const bankDetailId = data?.bankDetailId;
    const companyId = req?.user?.companyId;
    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (data?.bankName || data?.accountNo || data?.ifscCode || data?.panNo || data?.upiId) {
        const bankDetail = EmployeeBankDetail.findByPk(bankDetailId);

        let bankObj = {};

        bankObj.employeeId = employeeId;
        bankObj.bankName = data?.bankName || "";
        bankObj.accountNo = data?.accountNo || "";
        bankObj.ifscCode = data?.ifscCode || "";
        bankObj.panNo = data?.panNo || "";
        bankObj.upiId = data?.upiId || "";
        bankObj.bankHolderName = data?.bankHolderName || "";

        if (req?.files?.bankDocument?.length) {
          bankObj.bankDocument = req.files.bankDocument[0].location || bankDetail?.bankDocument;
        }

        if (req?.files?.adharCardFront?.length) {
          bankObj.adharCardFront = req.files.adharCardFront[0].location;
        }
        if (req?.files?.adharCardBack?.length) {
          bankObj.adharCardBack = req.files.adharCardBack[0].location;
        }

        if (req?.files?.panCard?.length) {
          bankObj.panCard = req.files.panCard[0].location;
        }

        if (bankDetailId) {
          bankObj.updatedBy = req?.user?.userId;
          const updated = await EmployeeBankDetail.update(bankObj, {
            where: {
              employeeId: employeeId,
              id: bankDetailId,
            },
          }).then(() => {
            return EmployeeBankDetail.findByPk(bankDetailId);
          });
          const replacement = {
            company_logo: req?.user?.companyDetail?.logoImage,
            company_name: req?.user?.companyDetail?.name,
            company_mail: req?.user?.companyDetail?.email,
            employee_name: employee?.firstName + " " + employee?.lastName,
          };
          await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);
          return res.status(200).send({ status: 200, data: updated });
        } else {
          if (req?.files?.bankDocument?.length) {
            bankObj.bankDocument = req.files.bankDocument[0].location;
          }

          if (req?.files?.adharCardFront?.length) {
            bankObj.adharCardFront = req.files.adharCardFront[0].location;
          }
          if (req?.files?.adharCardBack?.length) {
            bankObj.adharCardBack = req.files.adharCardBack[0].location;
          }

          if (req?.files?.panCard?.length) {
            bankObj.panCard = req.files.panCard[0].location;
          }
          bankObj.createdBy = bankObj.updatedBy = req?.user?.userId;
          bankObj.companyId = req?.user?.companyId;
          const newEmployeeBankDetail = await EmployeeBankDetail.create(bankObj);
          const replacement = {
            company_logo: req?.user?.companyDetail?.logoImage,
            company_name: req?.user?.companyDetail?.name,
            company_mail: req?.user?.companyDetail?.email,
            employee_name: employee?.firstName + " " + employee?.lastName,
          };
          await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);
          return res.status(200).send({ status: 200, data: newEmployeeBankDetail });
        }
      }
    }
  } catch (error) {
    console.error("Error update employee bank information:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeExperienceInformation = async (req, res) => {
  try {
    const employeeId = req.params.id;
    const expDetailId = req.query.experienceId;

    let data = req.body;
    const companyId = req?.user?.companyId;
    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (data) {
        let employeeExperienceDetail;
        let experienceObj = {};

        if (req?.files?.certificate?.length) {
          experienceObj.certificate = req.files.certificate[0].location;
        }

        experienceObj.employeeId = employeeId;
        experienceObj.companyName = data?.companyName || "";
        experienceObj.designation = data?.designation || "";
        experienceObj.startDate = data?.startDate || "";
        experienceObj.endDate = data?.endDate || "";
        experienceObj.updatedBy = req?.user?.userId;

        if (expDetailId) {
          employeeExperienceDetail = await EmployeeExperienceDetail.update(experienceObj, {
            where: {
              employeeId: employeeId,
              id: expDetailId,
            },
          }).then(() => {
            return EmployeeExperienceDetail.findByPk(expDetailId);
          });
        } else {
          experienceObj.createdBy = req?.user?.userId;
          experienceObj.companyId = req?.user?.companyId;

          employeeExperienceDetail = await EmployeeExperienceDetail.create(experienceObj);
        }
        const replacement = {
          company_logo: req?.user?.companyDetail?.logoImage,
          company_name: req?.user?.companyDetail?.name,
          company_mail: req?.user?.companyDetail?.email,
          employee_name: employee?.firstName + " " + employee?.lastName,
        };
        await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);
        return res.status(200).send({ status: 200, data: employeeExperienceDetail });
      }
    }
  } catch (error) {
    console.error("Error update employee experience information:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeDocumentInformation = async (req, res) => {
  try {
    const employeeId = req.params.id;
    const docDetailId = req.query.documentId;

    let data = req.body;
    const companyId = req?.user?.companyId;
    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (data) {
        let employeeDocDetail;
        let documentObj = {};

        if (req?.files?.document?.length) {
          documentObj.document = req.files.document[0].location;
        }

        documentObj.employeeId = employeeId;
        documentObj.name = data?.name || "";
        documentObj.updatedBy = req?.user?.userId;

        const checkAlreadyExists = await EmployeeDocument.findOne({
          where: {
            employeeDocumentId: { [Op.ne]: docDetailId },
            name: data.name,
            status: true,
            companyId: req?.user?.companyId,
            employeeId: employeeId,
          },
        });
        if (checkAlreadyExists) {
          return res.status(409).json({ error: "Document is already exists." });
        }

        if (docDetailId) {
          employeeDocDetail = await EmployeeDocument.update(documentObj, {
            where: {
              employeeId: employeeId,
              employeeDocumentId: docDetailId,
            },
          }).then(() => {
            return EmployeeDocument.findByPk(docDetailId);
          });
        } else {
          documentObj.createdBy = req?.user?.userId;
          documentObj.companyId = req?.user?.companyId;

          employeeDocDetail = await EmployeeDocument.create(documentObj);
        }
        // const replacement = {
        //   company_logo: req?.user?.companyDetail?.logoImage,
        //   company_name: req?.user?.companyDetail?.name,
        //   company_mail: req?.user?.companyDetail?.email,
        //   employee_name: employee?.firstName + " " + employee?.lastName,
        // };
        // await sendEmployeeUpdateMail(
        //   req,
        //   employee?.email,
        //   replacement,
        //   "employee_update",
        //   companyId
        // );
        return res.status(200).send({ status: 200, data: employeeDocDetail });
      }
    }
  } catch (error) {
    console.error("Error update employee document information:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEmployeeEducationInformation = async (req, res) => {
  try {
    const employeeId = req.params.id;
    const eduDetailId = req.query?.educationId;

    let data = req.body;
    const companyId = req?.user?.companyId;

    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      if (data) {
        let employeeEducationeDetail;
        let educationObj = {};

        if (req?.files?.["10th"]?.length && data?.qualification === "10th") {
          educationObj.certificate = req?.files?.["10th"][0].location || educationDetail.certificate;
        }
        if (req?.files?.["12th"]?.length && data?.qualification === "12th") {
          educationObj.certificate = req?.files?.["12th"][0].location || educationDetail.certificate;
        }
        if (req?.files?.["Diploma"]?.length && data?.qualification === "Diploma") {
          educationObj.certificate = req?.files?.["Diploma"][0].location || educationDetail.certificate;
        }
        if (req?.files?.["Graduation"]?.length && data?.qualification === "Graduation") {
          educationObj.certificate = req?.files?.["Graduation"][0].location || educationDetail.certificate;
        }
        if (req?.files?.["Post Graduation"]?.length && data?.qualification === "Post Graduation") {
          educationObj.certificate = req?.files?.["Post Graduation"][0].location || educationDetail.certificate;
        }
        educationObj.employeeId = employeeId;

        educationObj.qualification = data?.qualification || "";
        educationObj.degree = data?.degree || "";
        educationObj.collegeName = data?.collegeName || "";
        educationObj.percentage = data?.percentage || "";
        educationObj.passingYear = data?.passingYear || "";
        educationObj.university = data?.university || "";
        educationObj.updatedBy = req?.user?.userId;

        if (eduDetailId) {
          const educationDetail = EmployeeEducationDetail.findByPk(eduDetailId);
          employeeEducationeDetail = await EmployeeEducationDetail.update(educationObj, {
            where: {
              employeeId: employeeId,
              id: eduDetailId,
            },
          }).then(() => {
            return EmployeeEducationDetail.findByPk(eduDetailId);
          });
        } else {
          educationObj.createdBy = req?.user?.userId;
          educationObj.companyId = req?.user?.companyId;
          employeeEducationeDetail = await EmployeeEducationDetail.create(educationObj);
        }
        const replacement = {
          company_logo: req?.user?.companyDetail?.logoImage,
          company_name: req?.user?.companyDetail?.name,
          company_mail: req?.user?.companyDetail?.email,
          employee_name: employee?.firstName + " " + employee?.lastName,
        };
        await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);
        return res.status(200).send({ status: 200, data: employeeEducationeDetail });
      }
    }
  } catch (error) {
    console.error("Error update employee education information:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateEmployeeBasicDetails = async (req, res) => {
  try {
    const employeeId = req.params.id;
    let data = req.body;

    if (!(data && data.firstName && data.lastName && data.joiningDate && data?.mobileNo && data?.gender && data?.departmentId && data?.designationId && data.email)) {
      return res.status(400).send({ error: "Enter required data" });
    }

    let employee = await Employee.findByPk(employeeId);

    if (employee === null) {
      return res.status(404).send({
        status: 404,
        error: "Employee not found",
      });
    } else {
      const checkAlreadyExists = await User.findOne({
        where: {
          userId: { [Op.ne]: employee.userId },
          [Op.or]: [{ email: data.email }, { mobileNo: data.mobileNo }],
          status: true,
          // companyId: req?.user?.companyId,
        },
      });
      if (checkAlreadyExists) {
        return res.status(409).json({ error: "Mobile/Email is already registered." });
      }

      if (req?.files?.profileImage?.length) {
        data.profileImage = req.files.profileImage[0].location;
      }
      data.updatedBy = req.user.userId;

      const updatedUser = await User.update(data, {
        where: {
          userId: employee.userId,
        },
      });

      const updated = await Employee.update(data, {
        where: { employeeId: employeeId },
      }).then(() => {
        return Employee.findByPk(employeeId);
      });

      const langIDS = data?.languageId?.split(",");
      if (langIDS.length) {
        const languageDetails = await EmployeeLanguageDetail.findAll({
          where: { employeeId: employeeId, companyId: req?.user?.companyId },
        });
        const itemsData = languageDetails.map((item) => item.dataValues);

        const existinglangIds = itemsData.map((item) => item.languageId?.toString());

        const itemsToDelete = existinglangIds.filter((oldItem) => !langIDS.includes(oldItem));
        const itemsToCreate = langIDS.filter((newItem) => !existinglangIds.includes(newItem));

        if (itemsToDelete.length > 0) {
          const detailIds = itemsData?.filter((item) => itemsToDelete.includes(item?.languageId?.toString()))?.map((item) => item?.id);
          if (detailIds?.length) {
            await EmployeeLanguageDetail.destroy({
              where: { id: detailIds },
            });
          }
        }

        if (itemsToCreate?.length) {
          for (const language of itemsToCreate) {
            let catObj = {};
            catObj.employeeId = employeeId;
            catObj.languageId = language;
            catObj.createdBy = catObj.updatedBy = req?.user?.userId;
            catObj.companyId = req?.user?.companyId;
            const newEmployeeLanguageDetail = await EmployeeLanguageDetail.create(catObj);
          }
        }
      }
      const companyId = req?.user?.companyId;
      // Send Mail
      const replacement = {
        company_logo: req?.user?.companyDetail?.logoImage,
        company_name: req?.user?.companyDetail?.name,
        company_mail: req?.user?.companyDetail?.email,
        employee_name: data?.firstName + " " + data?.lastName,
      };

      await sendEmployeeUpdateMail(req, employee?.email, replacement, "employee_update", companyId);

      if (data?.isResign && data?.resignationDate) {
        console.log(" ------------- in if resign employee ---------");

        let userIds = await User.findAll({
          where: {
            [Op.or]: [{ isHr: true }, { isAdmin: true }],
            companyId: companyId,
            status: true,
          },
        });
        let toEmails = userIds?.map((usr) => usr?.dataValues?.email);
        await sendUpdateResignationMailToHRAndAdmin(companyId, req, updated, toEmails);
        const deletedLeaves = await autoDeleteLeave(companyId, updated?.userId, data?.resignationDate);
        console.log("deleted leaves : ", deletedLeaves);
        if (deletedLeaves > 0) {
          // send system notification

          if (userIds?.length) {
            for (const userId of userIds) {
              const notificationReportToObj = {};
              notificationReportToObj.senderId = req?.user?.userId;
              notificationReportToObj.receiverId = userId?.dataValues?.userId;
              notificationReportToObj.link = `/leaveRequest`;
              notificationReportToObj.description = `${deletedLeaves} leave have been deleted for ${updated.firstName} ${
                updated?.lastName ? updated.lastName : ""
              } due to the update of the last working day.`;
              notificationReportToObj.heading = "Leave Request";
              notificationReportToObj.priorityId = 2;
              notificationReportToObj.type = "leave";
              notificationReportToObj.date = new Date();
              notificationReportToObj.companyId = req?.user?.companyId;
              addNotification(notificationReportToObj, req);
            }
          }
        }
      }

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendUpdateResignationMailToHRAndAdmin = async (companyId, req, empData, toEmails) => {
  const companyDetail = await Company.findByPk(companyId);
  let sampleData = await EmailNotification.findOne({
    where: {
      emailNotificationId: "Employee_Resigned",
      status: true,
      isActive: true,
      companyId: companyId,
    },
  });

  let haveToSend = true;

  if (!sampleData) {
    sampleData = await SampleTemplate.findOne({
      where: {
        emailNotificationId: "Employee_Resigned",
        isEmailMasterTemplate: false,
        status: true,
        isActive: true,
      },
    });

    let data = JSON.parse(JSON.stringify(sampleData));
    delete data.id;

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = companyId;

    const ipv4Address = getIpAddress(req);
    data.ipAddress = ipv4Address;

    const newTemplate = await EmailNotification.create(data);
    // return res.status(200).json({ status: 200, data: newTemplate });
  } else {
    if (!sampleData?.isSend) {
      haveToSend = false;
    }
  }

  const replacements = {
    employee_name: empData?.dataValues?.firstName + " " + (empData?.dataValues?.lastName ? empData?.dataValues?.lastName : ""),
    company_logo: companyDetail?.logoImage,
    company_name: companyDetail?.name,
    last_date: moment(empData?.dataValues?.resignationDate).format("DD/MM/YYYY"),
  };

  if (haveToSend) {
    for (const to of toEmails) {
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMail(companyId, to, sampleData.subject, body);
    }
  }
};

module.exports.deleteEmployee = async (req, res) => {
  const employeeId = req.params.id;
  try {
    const employee = await Employee.findByPk(employeeId);
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }
    const updatedEmployee = await Employee.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    ).then(() => {
      return Employee.findByPk(employeeId);
    });

    const updatedUser = await User.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          userId: employee.userId,
        },
      }
    );
    const updatedEmployeeBankDetail = await EmployeeBankDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );
    const updatedEmployeePersonalInformation = await EmployeePersonalDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );
    const updatedEmployeeExperience = await EmployeeExperienceDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );
    const updatedEmployeeEducation = await EmployeeEducationDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedEmployee });
  } catch (error) {
    console.error("Error delete employee:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteDocument = async (req, res) => {
  const employeeId = req.params.id;
  const employeeDocumentId = req.params.employeeDocumentId;
  try {
    const employee = await EmployeeDocument.findByPk(employeeDocumentId);
    if (!employee) {
      return res.status(404).json({ error: "Employee document not found" });
    }
    const updatedEmployeeDocument = await EmployeeDocument.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
          employeeDocumentId: employeeDocumentId,
        },
      }
    ).then(() => {
      return EmployeeDocument.findByPk(employeeDocumentId);
    });

    return res.status(200).json({ status: 200, data: updatedEmployeeDocument });
  } catch (error) {
    console.error("Error delete employee document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateEmployeeStatus = async (req, res) => {
  const employeeId = req.params.id;
  const empStatus = req.params.status;
  try {
    const employee = await Employee.findByPk(employeeId);
    if (!employee) {
      return res.status(404).json({ error: "Employee not found" });
    }
    const updatedEmployee = await Employee.update(
      { isActive: empStatus, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    ).then(() => {
      return Employee.findByPk(employeeId);
    });
    const updatedUser = await User.update(
      { status: empStatus, updatedBy: req?.user?.userId },
      {
        where: {
          userId: employee.userId,
        },
      }
    );

    const updatedEmployeeBankDetail = await EmployeeBankDetail.update(
      { isActive: empStatus, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );
    const updatedEmployeePersonalInformation = await EmployeePersonalDetail.update(
      { isActive: empStatus, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );
    const updatedEmployeeExperience = await EmployeeExperienceDetail.update(
      { isActive: empStatus, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );
    const updatedEmployeeEducation = await EmployeeEducationDetail.update(
      { isActive: empStatus, updatedBy: req?.user?.userId },
      {
        where: {
          employeeId: employeeId,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedEmployee });
  } catch (error) {
    console.error("Error update employee status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendEmployeeUpdateMail = async (req, toEmail, replacements, templateId, companyId) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailTemplate.findOne({
      where: {
        templateStatus: true,
        templateId: templateId,
        companyId: companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: templateId,
          isEmailMasterTemplate: true,
          status: true,
          isActive: true,
        },
      });

      let sendData = {
        templateId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        templateStatus: 1,
        status: 1,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: companyId,
      };

      sampleData = await EmailTemplate.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);
      sendMail(req?.user?.companyId, toEmail, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};
