const { paginate } = require("../../common/pagination");
const moment = require("moment/moment");
const {
  JobApplication,
  Interview,
  InterviewDetail,
  CandidateExperienceDetail,
  InterviewQuestion,
  InterviewType,
  CandidateQuestion,
  User,
  EmailNotification,
  SampleTemplate,
  Company,
} = require("../../config/database");

const { addNotification } = require("../notification/notificationController");
const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");

module.exports.createJobApplication = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.firstName && data?.email && data?.contact && data?.experience && data?.companyId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    if (req?.files?.document?.length) {
      data.document = req.files.document[0].location;
    }

    let companyDetail = await Company.findOne({
      where: {
        companyId: data?.companyId,
      },
    });

    if (companyDetail?.reApplyAfterMonth) {
      let jobApplicationsUser = await JobApplication.findOne({
        where: {
          [Op.or]: [{ email: data?.email }, { contact: data?.contact }],
          companyId: data?.companyId,
        },
        order: [["createdAt", "DESC"]], // Ensures we get the most recent application
      });
      if (jobApplicationsUser) {
        const diffMonths = moment().diff(moment(jobApplicationsUser?.createdAt), "months");

        // Check if the user can reapply based on the difference in months
        if (diffMonths >= companyDetail?.reApplyAfterMonth) {
          data.reApply = false;
        } else {
          data.reApply = true;
        }
      }
    }

    const newApplication = await JobApplication.create(data);

    let company = await Company.findOne({
      where: {
        companyId: data?.companyId,
      },
    });

    // send mail to company admin
    const replacements = {
      company_logo: company?.logoImage || "",
      company_name: company?.name,
      company_mail: company?.email,
      mobileNo: company?.mobileNo,
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Job_application_email",
        status: true,
        companyId: data?.companyId,
        isActive: true,
      },
    });

    let haveToSend = true;

    let cc = sampleData?.cc || "";
    let bcc = sampleData?.bcc || "";

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Job_application_email",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;

      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = data?.companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      const newTemplate = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMail(data?.companyId, newApplication?.email, sampleData.subject, body, cc, bcc);
    }

    // const userIds = await User.findAll({
    //   where: {
    //     companyId: data?.companyId,
    //     [Op.or]: [{ isHr: true }, { isAdmin: true }],
    //   },
    //   attributes: ["userId"],
    // });

    // if (userIds?.length) {
    //   for (const userId of userIds) {
    //     const notificationObj = {};
    //     notificationObj.senderId = req?.user?.userId;
    //     notificationObj.receiverId = userId?.dataValues?.userId;
    //     notificationObj.link = `/jobApplications`;
    //     notificationObj.description = `A new candidate has applied for the position on ${moment(
    //       newApplication.createdAt
    //     ).format("DD-MM-YYYY")}`;
    //     notificationObj.heading = "New Job Application Received!🚀";
    //     notificationObj.priorityId = 1;
    //     notificationObj.type = "Job Applications";
    //     notificationObj.date = new Date();
    //     notificationObj.companyId = data?.companyId;
    //     addNotification(notificationObj, req);
    //   }
    // }

    return res.status(200).json({ status: 200, data: newApplication });
  } catch (error) {
    console.error("Error creating job application:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createJobApplicationManually = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.firstName && data?.email && data?.contact && data?.experience)) {
      return res.status(400).send({ error: "All input is required" });
    }

    if (req?.files?.document?.length) {
      data.document = req.files.document[0].location;
    }

    data.manualAdd = true;
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    let companyDetail = await Company.findOne({
      where: {
        companyId: req?.user?.companyId,
      },
    });
    if (companyDetail?.reApplyAfterMonth) {
      let jobApplicationsUser = await JobApplication.findOne({
        where: {
          [Op.or]: [{ email: data?.email }, { contact: data?.contact }],
          companyId: req?.user?.companyId,
        },
        order: [["createdAt", "DESC"]], // Ensures we get the most recent application
      });
      if (jobApplicationsUser) {
        const diffMonths = moment().diff(moment(jobApplicationsUser?.createdAt), "months");

        // Check if the user can reapply based on the difference in months
        if (diffMonths >= companyDetail?.reApplyAfterMonth) {
          data.reApply = false;
        } else {
          data.reApply = true;
        }
      }
    }

    const newApplication = await JobApplication.create(data);

    if (JSON.parse(data?.candidateExperienceDetails)?.length) {
      for (let val of JSON.parse(data?.candidateExperienceDetails)) {
        delete val.candidateExperienceId;
        if (val?.startDate == "") {
          delete val.startDate;
        }
        if (val?.endDate == "") {
          delete val.endDate;
        }
        val.applicationId = newApplication?.applicationId;
        val.companyId = req?.user?.companyId;
        val.createdBy = val.updatedBy = req?.user?.userId;
        const experienceDetail = await CandidateExperienceDetail.create(val);
      }
    }

    // send mail to company admin
    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      company_mail: req?.user?.companyDetail?.email,
      mobileNo: req?.user?.companyDetail?.mobileNo,
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Job_application_email",
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    let haveToSend = true;

    let cc = sampleData?.cc || "";
    let bcc = sampleData?.bcc || "";

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Job_application_email",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;

      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = req?.user?.companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      const newTemplate = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);

      await sendMail(req?.user?.companyId, newApplication?.email, sampleData.subject, body, cc, bcc);
    }

    const userIds = await User.findAll({
      where: {
        companyId: req?.user?.companyId,
        [Op.or]: [{ isHr: true }, { isAdmin: true }],
      },
      attributes: ["userId"],
    });

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/jobApplications`;
        notificationObj.description = `A new candidate has applied for the position on ${moment(newApplication.createdAt).format("DD-MM-YYYY")}`;
        notificationObj.heading = "New Job Application Received!🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "Job Applications";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }

    return res.status(200).json({ status: 200, data: newApplication });
  } catch (error) {
    console.error("Error creating job application manually:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateJobApplication = async (req, res) => {
  const applicationId = req?.params?.id;
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    const application = await JobApplication.findOne({
      where: {
        applicationId: applicationId,
        status: true,
      },
    });
    if (!application) {
      return res.status(404).send({
        status: 404,
        error: "Job application not found",
      });
    }

    if (req?.files?.document?.length) {
      data.document = req.files.document[0].location;
    }

    data.updatedBy = req?.user?.userId;

    const updatedApplication = await JobApplication.update(data, {
      where: { applicationId: applicationId },
    }).then(() => {
      return JobApplication.findByPk(applicationId);
    });

    if (JSON.parse(data?.candidateExperienceDetails?.length)) {
      for (let val of JSON.parse(data?.candidateExperienceDetails)) {
        if (val?.candidateExperienceId !== "") {
          val.updatedBy = req?.user?.userId;
          const experienceDetail = await CandidateExperienceDetail.update(val, {
            where: {
              candidateExperienceId: val?.candidateExperienceId,
              applicationId: applicationId,
            },
          });
        } else {
          val.applicationId = applicationId;
          val.companyId = req?.user?.companyId;
          val.createdBy = val.updatedBy = req?.user?.userId;
          const experienceDetail = await CandidateExperienceDetail.create(val);
        }
      }
    }

    return res.status(200).json({ status: 200, data: updatedApplication });
  } catch (error) {
    console.error("Error update job application:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteCandidateExperience = async (req, res) => {
  const candidateExperienceId = req?.params?.id;
  try {
    const experienceDetail = await CandidateExperienceDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: { candidateExperienceId: candidateExperienceId, status: true },
      }
    ).then(() => {
      return CandidateExperienceDetail.findByPk(candidateExperienceId);
    });

    return res.status(200).json({ status: 200, data: experienceDetail });
  } catch (error) {
    console.error("Error update job application:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getJobApplications = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;
    const sort = req?.query?.sortedColumn || "applicationId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const applicationStatus = req?.query?.applicationStatus;
    let order = [sort, sortOrder];
    const search = req?.query?.search;

    const authUser = req?.user;
    let includes = [
      {
        model: Interview,
        as: "interview",
        attributes: ["applicationId", "interviewId", "interviewDate", "startTime", "endTime", "interviewTypeId"],
        required: false,
        include: [
          {
            model: InterviewType,
            as: "interviewTypeDetails",
            attributes: ["interviewTypeId", "interviewType"],
            required: false,
          },
        ],
      },
    ];

    if (!authUser?.isAdmin && !authUser?.isHr) {
      includes.push({
        model: InterviewDetail,
        as: "interviewDetails",
        attributes: ["interviewDetailId", "interviewerId", "rating", "applicationId", "interviewStatus"],
        where: { interviewerId: authUser?.userId },
      });
    } else {
      includes.push({
        model: InterviewDetail,
        as: "interviewDetails",
        attributes: ["interviewDetailId", "interviewerId", "rating", "applicationId", "interviewStatus"],
        required: false,
      });
    }

    let query = { status: true, companyId: req?.user?.companyId };

    if (applicationStatus) {
      query["applicationStatus"] = applicationStatus;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (search) {
      query[Op.or] = [
        { applicationId: { [Op.like]: "%" + search + "%" } },
        { firstName: { [Op.like]: "%" + search + "%" } },
        { lastName: { [Op.like]: "%" + search + "%" } },
        { email: { [Op.like]: "%" + search + "%" } },
        { contact: { [Op.like]: "%" + search + "%" } },
        { experience: { [Op.like]: "%" + search + "%" } },
        { applicationStatus: { [Op.like]: "%" + search + "%" } },
        { jobTitle: { [Op.like]: "%" + search + "%" } },
      ];
    }

    const applications = await JobApplication.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      order: [order],
      include: includes,
    });
    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: applications?.rows,
      count: applications?.count || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getDeletedJobApplications = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const pageSize = req.query.pageSize || 10;
    const sort = req?.query?.sortedColumn || "updatedAt";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];
    const search = req?.query?.search;

    const authUser = req?.user;
    let includes = [
      {
        model: Interview,
        as: "interview",
        attributes: ["applicationId", "interviewId", "interviewDate", "startTime", "endTime", "interviewTypeId"],
        required: false,
        include: [
          {
            model: InterviewType,
            as: "interviewTypeDetails",
            attributes: ["interviewTypeId", "interviewType"],
            required: false,
          },
        ],
      },
    ];

    if (!authUser?.isAdmin && !authUser?.isHr) {
      includes.push({
        model: InterviewDetail,
        as: "interviewDetails",
        attributes: ["interviewDetailId", "interviewerId", "rating", "applicationId", "interviewStatus"],
        where: { interviewerId: authUser?.userId },
      });
    } else {
      includes.push({
        model: InterviewDetail,
        as: "interviewDetails",
        attributes: ["interviewDetailId", "interviewerId", "rating", "applicationId", "interviewStatus"],
        required: false,
      });
    }

    let query = { status: false, companyId: req?.user?.companyId };

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (search) {
      query[Op.or] = [
        { applicationId: { [Op.like]: "%" + search + "%" } },
        { firstName: { [Op.like]: "%" + search + "%" } },
        { lastName: { [Op.like]: "%" + search + "%" } },
        { email: { [Op.like]: "%" + search + "%" } },
        { contact: { [Op.like]: "%" + search + "%" } },
        { experience: { [Op.like]: "%" + search + "%" } },
        { applicationStatus: { [Op.like]: "%" + search + "%" } },
        { jobTitle: { [Op.like]: "%" + search + "%" } },
      ];
    }

    const applications = await JobApplication.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      order: [order],
      include: includes,
    });
    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: applications?.rows,
      count: applications?.count || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getJobApplication = async (req, res) => {
  const applicationId = req.params.id;
  try {
    if (!applicationId) {
      return res.status(400).send({ error: "Application Id Not Found" });
    }
    const authUser = req?.user;
    let includes = [
      {
        model: CandidateExperienceDetail,
        as: "candidateExperienceDetails",
        required: false,
        where: { status: true },
      },
      {
        model: Interview,
        as: "interview",
        attributes: ["interviewId", "interviewDate", "startTime", "endTime", "interviewTypeId"],
        required: false,
        include: [
          {
            model: InterviewType,
            as: "interviewTypeDetails",
            attributes: ["interviewTypeId", "interviewType"],
            required: false,
          },
        ],
      },
    ];

    // if (!authUser?.isAdmin && !authUser?.isHr) {
    //   includes.push({
    //     model: InterviewDetail,
    //     as: "interviewDetails",
    //     attributes: [
    //       "interviewDetailId",
    //       "interviewerId",
    //       "interviewId",
    //       "rating",
    //       "applicationId",
    //       "interviewStatus",
    //     ],

    //     where: { interviewerId: authUser?.userId },
    //     include: [
    //       {
    //         model: Interview,
    //         as: "interview",
    //         attributes: [
    //           "interviewId",
    //           "interviewDate",
    //           "startTime",
    //           "endTime",
    //           "interviewTypeId",
    //         ],
    //         required: false,
    //         include: [
    //           {
    //             model: InterviewType,
    //             as: "interviewTypeDetails",
    //             attributes: ["interviewTypeId", "interviewType"],
    //             required: false,
    //           },
    //         ],
    //       },
    //       {
    //         model: User,
    //         as: "interviewerDetail",
    //         attributes: ["firstName", "lastName"],
    //       },
    //       {
    //         model: CandidateQuestion,
    //         as: "candidateQuestionDetails",
    //         attributes: [
    //           "candidateQuestionId",
    //           "interviewerId",
    //           "applicationId",
    //           "question",
    //           "answer",
    //         ],
    //         where: { interviewerId: authUser?.userId },
    //         required: false,
    //       },
    //       {
    //         model: InterviewQuestion,
    //         as: "interviewQuestionDetails",
    //         attributes: [
    //           "interviewQuestionId",
    //           "interviewerId",
    //           "applicationId",
    //           "question",
    //           "answer",
    //         ],
    //         where: { interviewerId: authUser?.userId },
    //         required: false,
    //       },
    //     ],
    //   });
    // } else {
    includes.push({
      model: InterviewDetail,
      as: "interviewDetails",
      attributes: ["interviewDetailId", "interviewerId", "interviewId", "rating", "applicationId", "interviewStatus"],
      required: false,
      include: [
        {
          model: Interview,
          as: "interview",
          attributes: ["interviewId", "interviewDate", "startTime", "endTime", "interviewTypeId"],
          required: false,
          include: [
            {
              model: InterviewType,
              as: "interviewTypeDetails",
              attributes: ["interviewTypeId", "interviewType"],
              required: false,
            },
          ],
        },
        {
          model: User,
          as: "interviewerDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: CandidateQuestion,
          as: "candidateQuestionDetails",
          attributes: ["candidateQuestionId", "interviewerId", "applicationId", "question", "answer"],
          required: false,
        },
        {
          model: InterviewQuestion,
          as: "interviewQuestionDetails",
          attributes: ["interviewQuestionId", "interviewerId", "applicationId", "question", "answer"],
          required: false,
        },
      ],
    });
    // }
    const application = await JobApplication.findOne({
      where: {
        applicationId: applicationId,
        status: true,
      },
      include: includes,
    });
    return res.status(200).json({ status: 200, data: application });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.scheduleInterview = async (req, res) => {
  try {
    const applicationId = req.params.id;
    let data = req.body;
    if (!(data && data?.interviewerId && data?.interviewTypeId && data?.interviewDate && data?.startTime && data?.endTime)) {
      return res.status(400).send({ error: "All inputs are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    data.applicationId = applicationId;
    const newInterview = await Interview.create(data);
    const interviewerIds = data?.interviewerId || [];
    const companyAdmin = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });
    if (interviewerIds?.length) {
      // Check if admin is already in interviewerIds
      const isAdminInInterviewerIds = interviewerIds.some((member) => member.toString() === companyAdmin?.userId?.toString());
      for (const interviewer of interviewerIds) {
        let interviewObj = {};
        interviewObj.interviewId = newInterview.interviewId;
        interviewObj.applicationId = applicationId;
        interviewObj.companyId = req?.user?.companyId;
        interviewObj.interviewerId = interviewer;
        interviewObj.createdBy = interviewObj.updatedBy = req?.user?.userId;
        const newInterviewDetail = await InterviewDetail.create(interviewObj);

        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = interviewer;
        notificationObj.link = `/jobApplications`;
        notificationObj.description = `Interview schedule on ${new Date(data?.interviewDate).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })} at ${moment(newInterview?.startTime).format("h:mm A")}`;
        notificationObj.heading = "Interview schedule";
        notificationObj.priorityId = 1;
        notificationObj.type = "Job Applications";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
      // Only send admin notification if admin is not already in interviewerIds
      if (req?.user?.userId !== companyAdmin?.userId && !isAdminInInterviewerIds) {
        const adminNotificationObj = {};
        adminNotificationObj.senderId = req?.user?.userId;
        adminNotificationObj.receiverId = companyAdmin?.userId;
        adminNotificationObj.link = `/jobApplications`;
        adminNotificationObj.description = `Interview schedule on ${new Date(data?.interviewDate).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })} at ${moment(newInterview?.startTime).format("h:mm A")}`;
        adminNotificationObj.heading = "Interview schedule";
        adminNotificationObj.priorityId = 1;
        adminNotificationObj.type = "Job Applications";
        adminNotificationObj.date = new Date();
        adminNotificationObj.companyId = req?.user?.companyId;
        addNotification(adminNotificationObj, req);
      }
    }
    const updateApplication = await JobApplication.update(
      {
        applicationStatus: "interview_scheduled",
        updatedBy: req?.user?.userId,
      },
      {
        where: {
          applicationId: applicationId,
        },
      }
    );

    let JobApplicaiton = await JobApplication.findOne({
      where: {
        applicationId: applicationId,
      },
    });
    // Convert startTime and endTime to moment objects
    const startTime = moment(newInterview?.startTime);
    const endTime = moment(newInterview?.endTime);

    // Calculate the duration between the two times
    const duration = moment.duration(endTime.diff(startTime));

    // Fetch the interviewers' details
    let findUser = await User.findAll({
      where: {
        userId: interviewerIds,
      },
      attributes: ["firstName", "lastName"],
    });
    const timezone = req?.user?.companyDetail?.timeZone;

    // Combine firstName and lastName with a space in between, and then join with commas
    let interviewerNames = findUser.map((user) => `${user.firstName} ${user.lastName}`).join(", ");

    // Email replacements for candidate mail
    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      jobTitle: JobApplicaiton?.jobTitle,
      candidate_name: JobApplicaiton?.firstName + " " + JobApplicaiton?.lastName,
      interviewDate: moment(data?.interviewDate).format("DD/MM/YYYY"),
      startTime: moment(newInterview?.startTime).tz(timezone).format("h:mm A"),
      duration: `${Math.floor(duration.asHours())}:${duration.minutes()}`, // Format duration as hh:mm
      InterviewerNames: interviewerNames,
    };

    // Send emails to SuperAdmins and CRM users
    await sendEmailNotification(
      "Interview_schedule_CN", // Email template ID for SuperAdmins
      req?.user?.companyId,
      replacements,
      JobApplicaiton?.email, // User type conditions
      req
    );

    const replacementForAdminAndInterviewer = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      jobTitle: JobApplicaiton?.jobTitle,
      candidate_name: JobApplicaiton?.firstName + " " + JobApplicaiton?.lastName,
      interviewDate: moment(data?.interviewDate).format("DD/MM/YYYY"),
      startTime: moment(newInterview?.startTime).tz(timezone).format("h:mm A"),
    };

    // Send emails to SuperAdmins and CRM users
    await sendEmailNotificationForAssignee(
      "interview_assign", // Email template ID for SuperAdmins
      req?.user?.companyId,
      replacementForAdminAndInterviewer,
      [{ isAdmin: true, userId: data?.interviewerId }], // User type conditions
      req
    );

    return res.status(200).json({ status: 200, data: newInterview });
  } catch (error) {
    console.error("Error scheduled interview:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendEmailNotificationForAssignee = async (emailNotificationId, companyId, replacements, userTypeConditions, req) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId,
        status: true,
        isActive: true,
        companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId,
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template
      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      sampleData = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);

      // Find users based on conditions like isSuperAdmin, isAdmin, etc.
      const userDetails = await User.findAll({
        where: {
          companyId, // Ensure the companyId is filtered
          [Op.or]: userTypeConditions, // User conditions (isSuperAdmin, isAdmin, etc.)
        },
        attributes: ["email"],
      });

      // Extract emails and send the email notifications
      const emails = userDetails.map((user) => user.email);
      for (let email of emails) {
        console.log(email, "email");
        await sendMail(req?.user?.companyId, email, sampleData.subject, body);
      }
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

const sendEmailNotification = async (emailNotificationId, companyId, replacements, email, req) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId,
        status: true,
        isActive: true,
        companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId,
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template
      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      sampleData = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);

      await sendMail(req?.user?.companyId, email, sampleData.subject, body);
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

module.exports.feedbackInterview = async (req, res) => {
  try {
    const applicationId = req.params.id;
    const interviewDetailId = req?.params?.interviewDetailId;
    const authUserId = req?.user?.userId;
    let data = req.body;
    if (!(data && data?.rating && data?.interviewStatus)) {
      return res.status(400).send({ error: "Enter required inputs are required" });
    }

    const interviewDetail = await InterviewDetail.findOne({
      where: {
        interviewDetailId: interviewDetailId,
        applicationId: applicationId,
      },
      include: [
        {
          model: Interview,
          as: "interview",
          attributes: [
            "interviewId",
            // "cc",
            "createdBy",
            // "interviewDate",
            // "startTime",
            // "endTime",
            "interviewTypeId",
          ],
          required: false,
          include: [
            {
              model: InterviewType,
              as: "interviewTypeDetails",
              attributes: ["interviewTypeId", "interviewType"],
              required: false,
            },
          ],
        },
      ],
    });
    interviewDetail.updatedBy = req?.user?.userId;
    interviewDetail.rating = data?.rating;
    interviewDetail.interviewStatus = data?.interviewStatus;

    await interviewDetail.save();

    const interviewQuestions = data?.interviewQuestion || [];
    const candidateQuestions = data?.candidateQuestion || [];

    if (interviewQuestions?.length) {
      for (const que of interviewQuestions) {
        let queObj = {};
        queObj.question = que?.question;
        queObj.answer = que?.answer;
        queObj.companyId = req?.user?.companyId;
        queObj.interviewId = interviewDetail?.interviewId;
        queObj.applicationId = applicationId;
        queObj.interviewerId = authUserId;
        queObj.interviewDetailId = interviewDetailId;
        queObj.createdBy = queObj.updatedBy = req?.user?.userId;

        const newInterviewQuestion = await InterviewQuestion.create(queObj);

        // const notificationObj = {};
        // notificationObj.senderId = req?.user?.userId;
        // notificationObj.receiverId = interviewDetail?.interview?.createdBy;
        // notificationObj.link = `/jobApplications`;
        // notificationObj.description = `Interview completed on ${new Date(
        //   data?.interviewDate
        // ).toLocaleDateString("en-GB", {
        //   day: "2-digit",
        //   month: "2-digit",
        //   year: "numeric",
        // })} at ${moment(newInterview?.startTime).format("h:mm A")}`;
        // notificationObj.heading = "Interview schedule";
        // notificationObj.priorityId = 1;
        // notificationObj.type = "Job Applications";
        // notificationObj.date = new Date();
        // notificationObj.companyId = req?.user?.companyId;
        // addNotification(notificationObj, req);
      }
    }
    if (candidateQuestions?.length) {
      for (const que of candidateQuestions) {
        let queObj = {};
        queObj.question = que?.question;
        queObj.answer = que?.answer;
        queObj.companyId = req?.user?.companyId;
        queObj.interviewId = interviewDetail?.interviewId;
        queObj.applicationId = applicationId;
        queObj.interviewerId = authUserId;
        queObj.interviewDetailId = interviewDetailId;
        queObj.createdBy = queObj.updatedBy = req?.user?.userId;

        const newCandidateQuestion = await CandidateQuestion.create(queObj);

        // const notificationObj = {};
        // notificationObj.senderId = req?.user?.userId;
        // notificationObj.receiverId = interviewDetail?.interview?.createdBy;
        // notificationObj.link = `/jobApplications`;
        // notificationObj.description = `Interview completed on ${new Date(
        //   data?.interviewDate
        // ).toLocaleDateString("en-GB", {
        //   day: "2-digit",
        //   month: "2-digit",
        //   year: "numeric",
        // })} at ${moment(newInterview?.startTime).format("h:mm A")}`;
        // notificationObj.heading = "Interview schedule";
        // notificationObj.priorityId = 1;
        // notificationObj.type = "Job Applications";
        // notificationObj.date = new Date();
        // notificationObj.companyId = req?.user?.companyId;
        // addNotification(notificationObj, req);
      }
    }
    const updateApplication = await JobApplication.update(
      {
        applicationStatus: "interview_inprogress",
        updatedBy: req?.user?.userId,
      },
      {
        where: {
          applicationId: applicationId,
        },
      }
    );
    return res.status(200).json({ status: 200, data: interviewDetail });
  } catch (error) {
    console.error("Error feedback interview:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateApplicationStatus = async (req, res) => {
  try {
    const applicationId = req.params.id;
    const applicationStatus = req.params.status;
    let data = req.body;
    if (!applicationStatus || !["hired", "declined", "interview_completed"].includes(applicationStatus)) {
      return res.status(400).send({ error: "Invalid status" });
    }

    const updateApplication = await JobApplication.update(
      {
        applicationStatus: applicationStatus,
        updatedBy: req?.user?.userId,
      },
      {
        where: {
          applicationId: applicationId,
        },
      }
    );

    const updateInterview = await Interview.update(
      {
        interviewStatus: applicationStatus,
        updatedBy: req?.user?.userId,
      },
      {
        where: {
          applicationId: applicationId,
        },
      }
    );
    return res.status(200).json({ status: 200, data: updateApplication });
  } catch (error) {
    console.error("Error update application status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteJobApplication = async (req, res) => {
  const applicationId = req.params.id;
  try {
    const application = await JobApplication.findByPk(applicationId);
    if (!application) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedJobApplication = await JobApplication.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          applicationId: applicationId,
        },
      }
    ).then(() => {
      return JobApplication.findByPk(applicationId);
    });
    return res.status(200).json({ status: 200, data: updatedJobApplication });
  } catch (error) {
    console.error("Error delete application:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
