const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { EmployeeModule, Company, FormMaster, CompanyModule, User, FormAccess, EmailNotification, SampleTemplate, EmailNotificationFooter } = require("../../config/database");
const crypto = require("crypto");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");
const moment = require("moment/moment");
const { addNotification } = require("../notification/notificationController");

module.exports.getEmployeeModules = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "employeeModuleId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    const companyId = req?.query?.companyId;
    const roleId = req?.query?.roleId;
    const userId = req?.query?.userId;

    let authUser = req?.user;

    let query = {
      status: true,
      // isActive: true,
    };

    if (roleId) {
      query["roleId"] = roleId;
    }
    if (userId) {
      query["userId"] = userId;
    }

    if (!authUser?.isSuperAdmin) {
      query["companyId"] = authUser?.companyId;
    } else if (companyId) {
      query["companyId"] = companyId;
    }

    query["startDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    const employeeModules = await EmployeeModule.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },

        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...employeeModules?.rows],
      count: employeeModules?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createEmployeeModule = async (req, res) => {
  try {
    let authUser = req?.user;
    let data = req.body;

    if (!data && !data.companyModuleId && !data.companyId && !data?.userId) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const companyModuleDetail = await CompanyModule.findByPk(data.companyModuleId);

    const checkAlreadyExists = await EmployeeModule.findOne({
      where: {
        companyId: data?.companyId,
        userId: data?.userId,
        companyModuleId: data?.companyModuleId,
        isActive: true,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({
        error: "This employee is already subscribed to this module. No further action is required.",
      });
    }

    let moduleData = {
      companyId: data?.companyId,
      userId: data?.userId,
      companyModuleId: data?.companyModuleId,
      roleId: companyModuleDetail?.roleId,
      isFreeTrial: companyModuleDetail?.isFreeTrial,
      startDate: new Date(),
      createdBy: authUser?.userId,
      updatedBy: authUser?.userId,
    };
    const newData = await EmployeeModule.create(moduleData);

    // for send mail code below

    // Fetch module linkName
    const Module = await FormMaster.findOne({
      where: { roleId: newData?.roleId },
      attributes: ["linkName"],
    });

    const userData = await User.findOne({
      where: { userId: data?.userId },
    });

    const userDataForSuperAdmin = await User.findOne({
      where: {
        [Op.and]: { isSuperAdmin: true }, // User conditions (isSuperAdmin, isAdmin, etc.)
      },
      include: [
        {
          model: Company,
          as: "companyDetail",
          attributes: ["companyId", "logoImage", "name"],
        },
      ],
    });

    const companyName = await Company.findOne({
      where: {
        companyId: newData?.companyId,
      },
    });

    let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
      where: {
        isCrmManage: true,
        status: true,
      },
    });

    // Email replacements
    const replacements = {
      company_logo: userDataForSuperAdmin?.dataValues?.companyDetail?.logoImage,
      company_name: companyName?.dataValues?.name,
      module_name: Module?.dataValues?.linkName,
      subscription_date: moment().format("DD/MM/YYYY"),
      user_name: userData?.dataValues?.firstName + " " + userData?.dataValues?.lastName,
    };

    // Send emails to SuperAdmins and CRM users
    await sendEmailNotification(
      "Employee_subscription_SA_crmuser", // Email template ID for SuperAdmins
      userDataForSuperAdmin?.dataValues?.companyId,
      replacements,
      [{ isSuperAdmin: true }, { userType: "crmManageUser" }], // User type conditions
      userDataForSuperAdmin?.dataValues?.companyId,
      req,
      EmailNotificaitonFooter?.footerBody
    );

    // Send emails to Admin users
    await sendEmailNotification(
      "Employee_subscription_CA_crmuser", // Email template ID for Admins
      userDataForSuperAdmin?.dataValues?.companyId,
      replacements,
      [{ isAdmin: true }], // User type conditions
      newData?.companyId,
      req,
      EmailNotificaitonFooter?.footerBody
    );

    // send notification with superadmin and crm user
    let userIds = await User.findAll({
      where: {
        [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
      },
    });

    let userAdminId = await User.findOne({
      where: {
        [Op.or]: [{ isAdmin: true }],
        companyId: newData?.companyId,
      },
    });

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/employeeSubscription`;
        notificationObj.description = `Great news! ${companyName?.dataValues?.name} has successfully started employee subscription  to the ${Module?.dataValues?.linkName} module.`;
        notificationObj.heading = "New employee subscription activated 🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "Employee Subscription";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        await addNotification(notificationObj, req);
      }
    }

    // send notification with admin
    const notificationObj = {};
    notificationObj.senderId = req?.user?.userId;
    notificationObj.receiverId = userAdminId?.dataValues?.userId;
    notificationObj.link = `/employeeSubscription`;
    notificationObj.description = `Success! You’ve granted ${userData?.dataValues?.firstName + " " + userData?.dataValues?.lastName} the ${
      Module?.dataValues?.linkName
    } module subscription.`;
    notificationObj.heading = "New employee subscription activated  🚀";
    notificationObj.priorityId = 1;
    notificationObj.type = "Employee Subscription";
    notificationObj.date = new Date();
    notificationObj.companyId = newData?.companyId;
    await addNotification(notificationObj, req);

    // send notification to employee
    const notificationObjEmployee = {};
    notificationObjEmployee.senderId = req?.user?.userId;
    notificationObjEmployee.receiverId = data?.userId;
    notificationObjEmployee.link = `/employeeSubscription`;
    notificationObjEmployee.description = `A ${Module?.dataValues?.linkName} subscription has been started to your account by the ${companyName?.dataValues?.name}`;
    notificationObjEmployee.heading = "New employee subscription activated  🚀";
    notificationObjEmployee.priorityId = 1;
    notificationObjEmployee.type = "Employee Subscription";
    notificationObjEmployee.date = new Date();
    notificationObjEmployee.companyId = newData?.companyId;
    await addNotification(notificationObjEmployee, req);

    return res.status(200).json({
      status: 200,
      data: newData,
      message: "Modules added successfully.",
    });
  } catch (error) {
    console.error("Error creating employee module:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendEmailNotification = async (emailNotificationId, companyId, replacements, userTypeConditions, userCompany, req, footerBody) => {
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
          companyId: userCompany, // Ensure the companyId is filtered
          [Op.or]: userTypeConditions, // User conditions (isSuperAdmin, isAdmin, etc.)
        },
        attributes: ["email"],
      });

      // Extract emails and send the email notifications
      const emails = userDetails.map((user) => user.email);
      for (let email of emails) {
        await sendMailFromSuperAdminOrCRMManageUser(req?.user?.companyId, email, sampleData.subject, body, "", "", (isCrmManage = 1), footerBody);
      }
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

module.exports.unSubscribeEmployeeModule = async (req, res) => {
  try {
    let employeeModuleId = req.body.employeeModuleId;

    const eMod = await EmployeeModule.findOne({
      where: { employeeModuleId: employeeModuleId, isActive: true },
    });

    const allRoleIds = await FormMaster.findAll({
      where: { parentId: eMod?.roleId },
    });
    const roleIds = allRoleIds?.map((mod) => mod?.roleId);

    const permission = await FormAccess.update(
      {
        isAdd: "n",
        isEdit: "n",
        isView: "n",
        isDelete: "n",
        isList: "n",
      },
      {
        where: {
          roleId: roleIds,
          status: true,
          userId: eMod.userId,
          companyId: eMod.companyId,
        },
      }
    );

    const updatedEmployeeModules = await EmployeeModule.update(
      { isActive: false, endDate: new Date(), updatedBy: req?.user?.userId },
      {
        where: {
          employeeModuleId: employeeModuleId,
        },
      }
    );
    const sessionId = crypto.randomBytes(16).toString("hex");

    await User.update({ currentSession: sessionId }, { where: { userId: eMod.userId } });

    // for send mail code below

    // Fetch module linkName
    const Module = await FormMaster.findOne({
      where: { roleId: eMod?.roleId },
      attributes: ["linkName"],
    });

    const userData = await User.findOne({
      where: { userId: eMod?.userId },
    });

    const userDataForSuperAdmin = await User.findOne({
      where: {
        [Op.and]: { isSuperAdmin: true }, // User conditions (isSuperAdmin, isAdmin, etc.)
      },
      include: [
        {
          model: Company,
          as: "companyDetail",
          attributes: ["companyId", "logoImage", "name"],
        },
      ],
    });

    const companyName = await Company.findOne({
      where: {
        companyId: eMod?.companyId,
      },
    });

    let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
      where: {
        isCrmManage: true,
        status: true,
      },
    });

    // Email replacements
    const replacements = {
      company_logo: userDataForSuperAdmin?.dataValues?.companyDetail?.logoImage,
      company_name: companyName?.dataValues?.name,
      module_name: Module?.dataValues?.linkName,
      effective_date: moment().format("DD/MM/YYYY"),
      user_name: userData?.dataValues?.firstName + " " + userData?.dataValues?.lastName,
    };

    // Send emails to SuperAdmins and CRM users
    await sendEmailNotification(
      "Employee_unsubscribe_SA_crmuser", // Email template ID for SuperAdmins
      userDataForSuperAdmin?.dataValues?.companyId,
      replacements,
      [{ isSuperAdmin: true }, { userType: "crmManageUser" }], // User type conditions
      userDataForSuperAdmin?.dataValues?.companyId,
      req,
      EmailNotificaitonFooter?.footerBody
    );

    // Send emails to Admin users
    await sendEmailNotification(
      "Employee_unsubscribe_CA_crmuser", // Email template ID for Admins
      userDataForSuperAdmin?.dataValues?.companyId,
      replacements,
      [{ isAdmin: true }], // User type conditions
      eMod?.companyId,
      req,
      EmailNotificaitonFooter?.footerBody
    );

    if (req?.user?.isSuperAdmin) {
      // send notification with superadmin and crm user
      let userIds = await User.findAll({
        where: {
          [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
        },
      });

      let userAdminId = await User.findOne({
        where: {
          [Op.or]: [{ isAdmin: true }],
          companyId: eMod?.companyId,
        },
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId?.dataValues?.userId;
          notificationObj.link = `/employeeSubscription`;
          notificationObj.description = `A ${Module?.dataValues?.linkName} module employee subscription has been ended in ${companyName?.dataValues?.name}`;
          notificationObj.heading = "Employee subscription ended.";
          notificationObj.priorityId = 1;
          notificationObj.type = "Employee Subscription";
          notificationObj.date = new Date();
          notificationObj.companyId = 1;
          await addNotification(notificationObj, req);
        }
      }

      // send notification with admin
      const notificationObj = {};
      notificationObj.senderId = req?.user?.userId;
      notificationObj.receiverId = userAdminId?.dataValues?.userId;
      notificationObj.link = `/employeeSubscription`;
      notificationObj.description = `A ${Module?.dataValues?.linkName} module employee subscription has been ended to your company by the ${req?.user?.companyDetail?.name}`;
      notificationObj.heading = "Employee subscription ended.";
      notificationObj.priorityId = 1;
      notificationObj.type = "Employee Subscription";
      notificationObj.date = new Date();
      notificationObj.companyId = userAdminId?.companyId;
      await addNotification(notificationObj, req);

      // send notification with employee
      const employeeNotificationObj = {};
      employeeNotificationObj.senderId = req?.user?.userId;
      employeeNotificationObj.receiverId = eMod?.userId;
      employeeNotificationObj.link = `/employeeSubscription`;
      employeeNotificationObj.description = `A ${Module?.dataValues?.linkName} module employee subscription has been ended to your account by the ${req?.user?.companyDetail?.name}.`;
      employeeNotificationObj.heading = "Employee subscription ended.";
      employeeNotificationObj.priorityId = 1;
      employeeNotificationObj.type = "Employee Subscription";
      employeeNotificationObj.date = new Date();
      employeeNotificationObj.companyId = userAdminId?.companyId;
      await addNotification(employeeNotificationObj, req);
    } else {
      // send notification with admin

      let userIds = await User.findAll({
        where: {
          [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
        },
      });

      let userAdminId = await User.findOne({
        where: {
          [Op.or]: [{ isAdmin: true }],
          companyId: eMod?.companyId,
        },
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId?.dataValues?.userId;
          notificationObj.link = `/employeeSubscription`;
          notificationObj.description = `Oops! It looks like ${companyName?.dataValues?.name} has unsubscribed employee subscription  from the ${Module?.dataValues?.linkName} module`;
          notificationObj.heading = "Employee subscription ended.";
          notificationObj.priorityId = 1;
          notificationObj.type = "Employee Subscription";
          notificationObj.date = new Date();
          notificationObj.companyId = 1;
          await addNotification(notificationObj, req);
        }
      }

      // send notification with admin
      const notificationObj = {};
      notificationObj.senderId = req?.user?.userId;
      notificationObj.receiverId = userAdminId?.userId;
      notificationObj.link = `/employeeSubscription`;
      notificationObj.description = `Oops! It looks like your company has unsubscribed employee subscription from the ${Module?.dataValues?.linkName} module.`;
      notificationObj.heading = "Employee subscription ended.";
      notificationObj.priorityId = 1;
      notificationObj.type = "Employee Subscription";
      notificationObj.date = new Date();
      notificationObj.companyId = userAdminId?.companyId;
      await addNotification(notificationObj, req);

      // send notification with employee
      const notificationObjEmployee = {};
      notificationObjEmployee.senderId = req?.user?.userId;
      notificationObjEmployee.receiverId = eMod?.userId;
      notificationObjEmployee.link = `/employeeSubscription`;
      notificationObjEmployee.description = `Oops! It looks like your company has unsubscribed employee subscription from the ${Module?.dataValues?.linkName} module.`;
      notificationObjEmployee.heading = "Employee subscription ended.";
      notificationObjEmployee.priorityId = 1;
      notificationObjEmployee.type = "Employee Subscription";
      notificationObjEmployee.date = new Date();
      notificationObjEmployee.companyId = userAdminId?.companyId;
      await addNotification(notificationObjEmployee, req);
    }

    return res.status(200).json({ status: 200, data: updatedEmployeeModules });
  } catch (error) {
    console.error("Error update employee module subscription:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
