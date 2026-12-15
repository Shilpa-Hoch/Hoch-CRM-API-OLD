const { Op, Sequelize } = require("sequelize");
const { paginate } = require("../../common/pagination");
const {
  CompanyModule,
  Company,
  FormMaster,
  Country,
  ModulePrice,
  EmployeeModule,
  FormAccess,
  User,
  EmailNotification,
  SampleTemplate,
  EmailNotificationFooter,
} = require("../../config/database");

const crypto = require("crypto");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");
const moment = require("moment/moment");
const { addNotification } = require("../notification/notificationController");

module.exports.getCompaniesModule = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "companyModuleId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    const companyId = req?.query?.companyId;
    const roleId = req?.query?.roleId;

    let authUser = req?.user;

    let query = {
      status: true,
      // isActive: true,
    };

    if (roleId) {
      query["roleId"] = roleId;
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

    const totalCount = await CompanyModule.count({
      where: query,
    });

    const companyModules = await CompanyModule.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name", "countryId"],
          include: [
            {
              model: Country,
              as: "countryDetail",
              attributes: ["name"],
              include: [
                {
                  model: ModulePrice,
                  as: "modulePriceDetails",
                  attributes: ["monthPrice", "roleId"],
                  where: {
                    countryId: Sequelize.col("company.countryDetail.countryId"),
                  },
                  required: false,
                },
              ],
            },
          ],
        },
        {
          model: FormMaster,
          as: "moduleDetail",
          attributes: ["linkName", "roleId"],
        },
        {
          model: EmployeeModule,
          as: "employeeModules",
          attributes: ["userId"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    // Adjust the data to include the price
    const data = companyModules.rows.map((module) => {
      const country = module.company.countryDetail;
      const roleId = module.moduleDetail.roleId;
      const priceDetails = country?.modulePriceDetails || [];
      const priceDetail = priceDetails.find((price) => price.roleId === roleId);
      const price = priceDetail ? priceDetail.monthPrice : null;

      return {
        ...module.get(),
        price,
      };
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data,
      count: totalCount,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllCompanyModules = async (req, res) => {
  const companyId = req?.params?.companyId;
  try {
    const displaySubModules = req?.query?.displaySubModules;
    let include = [
      {
        model: FormMaster,
        as: "moduleDetail",
        attributes: ["linkName", "roleId", "parentId"],
      },
    ];

    const companyModules = await CompanyModule.findAll({
      where: {
        isActive: true,
        companyId: companyId,
        status: true,
      },
      include: include,
    });
    if (displaySubModules?.toString() === "true") {
      let results = [];

      if (companyModules?.length) {
        for (let val of companyModules) {
          val = val.toJSON();
          const subModules = await FormMaster.findAll({
            where: { parentId: val.roleId },
            attributes: ["roleId", "parentId", "linkName"],
          });
          val["subModules"] = subModules;
          results.push(val);
        }
      }
      return res.status(200).json({ status: 200, data: results });
    }
    return res.status(200).json({ status: 200, data: companyModules });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createCompanyModule = async (req, res) => {
  try {
    let authUser = req?.user;
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }
    let newData;
    if (data?.roleId) {
      const checkAlreadyExists = await CompanyModule.findOne({
        where: {
          companyId: data?.companyId,
          roleId: data?.roleId,
          status: true,
          isActive: true,
        },
      });

      if (checkAlreadyExists) {
        return res.status(409).json({
          error: "This company is already subscribed to this module. No further action is required.",
        });
      }

      let moduleData = {
        roleId: data?.roleId,
        companyId: data?.companyId,
        startDate: new Date(),
        createdBy: authUser?.userId,
        updatedBy: authUser?.userId,
      };
      newData = await CompanyModule.create(moduleData);

      // Fetch module linkName
      const Module = await FormMaster.findOne({
        where: { roleId: newData?.roleId },
        attributes: ["linkName"],
      });

      const CompanyName = await Company.findOne({
        where: { companyId: newData?.companyId },
        attributes: ["name"],
      });

      const SuperAdminCompany = await Company.findOne({
        where: { companyId: 1 },
        attributes: ["name", "logoImage", "companyId"],
      });

      let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
        where: {
          isCrmManage: true,
          status: true,
        },
      });

      // Email replacements
      const replacements = {
        company_logo: SuperAdminCompany?.dataValues?.logoImage,
        company_name: CompanyName?.dataValues?.name,
        module_name: Module?.dataValues?.linkName,
        subscription_date: moment().format("DD/MM/YYYY"),
      };

      // Send emails to SuperAdmins and CRM users
      await sendEmailNotification(
        "module_subscription_SA_crmuser", // Email template ID for SuperAdmins
        SuperAdminCompany?.dataValues?.companyId,
        replacements,
        [{ isSuperAdmin: true }, { userType: "crmManageUser" }], // User type conditions
        SuperAdminCompany?.dataValues?.companyId, // for spacefic check company admin mail for send mail
        req,
        EmailNotificaitonFooter?.footerBody
      );

      // Send emails to Admin users
      await sendEmailNotification(
        "module_subscription_CA_crmuser", // Email template ID for Admins
        SuperAdminCompany?.dataValues?.companyId,
        replacements,
        [{ isAdmin: true }], // Admin user condition,
        newData?.companyId, // for spacefic check company admin mail for send mail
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
            companyId: newData?.companyId,
          },
        });

        if (userIds?.length) {
          for (const userId of userIds) {
            const notificationObj = {};
            notificationObj.senderId = req?.user?.userId;
            notificationObj.receiverId = userId?.dataValues?.userId;
            notificationObj.link = `/moduleSubscription`;
            notificationObj.description = `Success! You’ve granted ${CompanyName?.dataValues?.name} the ${Module?.dataValues?.linkName} module.`;
            notificationObj.heading = "New module subscribed 🚀";
            notificationObj.priorityId = 1;
            notificationObj.type = "Module Subscription";
            notificationObj.date = new Date();
            notificationObj.companyId = 1;
            await addNotification(notificationObj, req);
          }
        }

        // send notification with admin
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userAdminId?.userId;
        notificationObj.link = `/moduleSubscription`;
        notificationObj.description = `A ${Module?.dataValues?.linkName} module subscription has been started to your company by the ${req?.user?.companyDetail?.name} `;
        notificationObj.heading = "New module subscribed 🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "Module Subscription";
        notificationObj.date = new Date();
        notificationObj.companyId = userAdminId?.companyId;
        await addNotification(notificationObj, req);
      } else {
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
            notificationObj.link = `/moduleSubscription`;
            notificationObj.description = `Great news! ${CompanyName?.dataValues?.name} has successfully subscribed with the ${Module?.dataValues?.linkName} module.`;
            notificationObj.heading = "New module subscribed 🚀";
            notificationObj.priorityId = 1;
            notificationObj.type = "Module Subscription";
            notificationObj.date = new Date();
            notificationObj.companyId = 1;
            await addNotification(notificationObj, req);
          }
        }

        // send notification with admin
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userAdminId?.dataValues?.userId;
        notificationObj.link = `/moduleSubscription`;
        notificationObj.description = `Great news! you have successfully subscribed with the ${Module?.dataValues?.linkName} module.`;
        notificationObj.heading = "New module subscribed 🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "Module Subscription";
        notificationObj.date = new Date();
        notificationObj.companyId = newData?.companyId;
        await addNotification(notificationObj, req);
      }
    }

    if (data?.freeTrialRoleIds) {
      let message = "";

      let freeModuleData;
      if (data?.freeTrialRoleIds?.length) {
        for (const module of data?.freeTrialRoleIds) {
          const found = await CompanyModule.findOne({
            where: { roleId: module, companyId: data?.companyId, status: true },
            include: [
              {
                model: FormMaster,
                as: "moduleDetail",
                attributes: ["linkName", "roleId"],
              },
            ],
          });

          if (!found) {
            let moduleData = {
              roleId: module,
              isFreeTrial: true,
              companyId: data?.companyId,
              startDate: new Date(),
              createdBy: authUser?.userId,
              updatedBy: authUser?.userId,
            };
            freeModuleData = await CompanyModule.create(moduleData);
          } else {
            message += " " + found?.moduleDetail?.linkName;
          }
        }
      }

      if (message) {
        message += " Already Used.";
        return res.status(200).json({
          status: 200,
          data: freeModuleData,
          message: message,
        });
      }
    }

    return res.status(200).json({
      status: 200,
      data: newData,
      message: "Modules added successfully.",
    });
  } catch (error) {
    console.error("Error creating company module:", error);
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
      for (const email of emails) {
        await sendMailFromSuperAdminOrCRMManageUser(req?.user?.companyId, email, sampleData.subject, body, "", "", (isCrmManage = 1), footerBody);
      }
    }
  } catch (error) {
    console.error(`Error sending ${emailNotificationId} email:`, error);
  }
};

// module.exports.updateCompanyModuleSubscription = async (req, res) => {
//   try {
//     const isActive = req.params.isActive;
//     if (!isActive || !["true", "false"].includes(isActive)) {
//       return res.status(400).send({
//         error: "Company Module Subscription Status is required/invalid",
//       });
//     }

//     let companyId = req.body.companyId;
//     let roleId = req.body.roleId;

//     const updatedCompany = await Company.update(
//       { isActive: isActive, updatedBy: req?.user?.userId },
//       {
//         where: {
//           companyId: companyId,
//           roleId: roleId,
//         },
//       }
//     );

//     return res.status(200).json({ status: 200, data: updatedCompany });
//   } catch (error) {
//     console.error("Error update company module subscription:", error);
// let newErr = addErrorHandling(req, error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

module.exports.unSubscribeCompanyModule = async (req, res) => {
  try {
    let companyModuleId = req.body.companyModuleId;

    const companyModule = await CompanyModule.findOne({
      where: { companyModuleId: companyModuleId, isActive: true },
    });

    const eModules = await EmployeeModule.findAll({
      where: { companyModuleId: companyModuleId, isActive: true },
    });

    const allRoleIds = await FormMaster.findAll({
      where: { parentId: companyModule.roleId },
    });
    const roleIds = allRoleIds?.map((mod) => mod?.roleId);

    for (const eMod of eModules) {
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

      const sessionId = crypto.randomBytes(16).toString("hex");
      await User.update({ currentSession: sessionId }, { where: { userId: eMod.userId } });
    }

    // const sessionId = crypto.randomBytes(16).toString("hex");
    // await User.update(
    //   { currentSession: sessionId },
    //   { where: { companyId: companyModule.companyId, isAdmin: true } }
    // );

    const updatedEmployeeModules = await EmployeeModule.update(
      { isActive: false, endDate: new Date(), updatedBy: req?.user?.userId },
      {
        where: {
          companyModuleId: companyModuleId,
        },
      }
    );

    const updatedCompanyModules = await CompanyModule.update(
      { isActive: false, endDate: new Date(), updatedBy: req?.user?.userId },
      {
        where: {
          companyModuleId: companyModuleId,
        },
      }
    );

    // Fetch module linkName
    const Module = await FormMaster.findOne({
      where: { roleId: companyModule?.roleId },
      attributes: ["linkName"],
    });

    const CompanyData = await Company.findOne({
      where: { companyId: companyModule.companyId },
      attributes: ["name"],
    });

    const SuperAdminCompany = await Company.findOne({
      where: { companyId: 1 },
      attributes: ["name", "logoImage", "companyId"],
    });

    let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
      where: {
        isCrmManage: true,
        status: true,
      },
    });

    // Email replacements
    const replacements = {
      company_logo: SuperAdminCompany?.dataValues?.logoImage,
      company_name: CompanyData?.dataValues?.name,
      module_name: Module?.dataValues?.linkName,
      effective_date: moment().format("DD/MM/YYYY"),
    };

    // Send emails to SuperAdmins and CRM users
    await sendEmailNotification(
      "module_unsubscribe_SA_crmuser", // Email template ID for SuperAdmins
      SuperAdminCompany?.dataValues?.companyId,
      replacements,
      [{ isSuperAdmin: true }, { userType: "crmManageUser" }], // User type conditions
      SuperAdminCompany?.dataValues?.companyId,
      req,
      EmailNotificaitonFooter?.footerBody
    );

    // Send emails to Admin users
    await sendEmailNotification(
      "module_unsubscribe_CA_crmuser", // Email template ID for Admins
      SuperAdminCompany?.dataValues?.companyId,
      replacements,
      [{ isAdmin: true }], // Admin user condition
      companyModule?.companyId,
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
          companyId: companyModule?.companyId,
        },
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId?.dataValues?.userId;
          notificationObj.link = `/moduleSubscription`;
          notificationObj.description = `A ${Module?.dataValues?.linkName} module subscription has been ended in ${CompanyData?.dataValues?.name}.`;
          notificationObj.heading = "module unsubscribed";
          notificationObj.priorityId = 1;
          notificationObj.type = "Module Subscription";
          notificationObj.date = new Date();
          notificationObj.companyId = 1;
          await addNotification(notificationObj, req);
        }
      }

      // send notification with admin
      const notificationObj = {};
      notificationObj.senderId = req?.user?.userId;
      notificationObj.receiverId = userAdminId?.userId;
      notificationObj.link = `/moduleSubscription`;
      notificationObj.description = `A ${Module?.dataValues?.linkName} module subscription has been ended to your company by the ${SuperAdminCompany?.name}.`;
      notificationObj.heading = "module unsubscribed";
      notificationObj.priorityId = 1;
      notificationObj.type = "Module Subscription";
      notificationObj.date = new Date();
      notificationObj.companyId = userAdminId?.companyId;
      await addNotification(notificationObj, req);
    } else {
      // send notification with superadmin and crm user
      let userIds = await User.findAll({
        where: {
          [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
        },
      });

      let userAdminId = await User.findOne({
        where: {
          [Op.or]: [{ isAdmin: true }],
          companyId: companyModule?.companyId,
        },
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId?.dataValues?.userId;
          notificationObj.link = `/moduleSubscription`;
          notificationObj.description = `Oops! It looks like ${CompanyData?.dataValues?.name} has unsubscribed from the ${Module?.dataValues?.linkName} module.`;
          notificationObj.heading = "module unsubscribed";
          notificationObj.priorityId = 1;
          notificationObj.type = "Module Subscription";
          notificationObj.date = new Date();
          notificationObj.companyId = 1;
          await addNotification(notificationObj, req);
        }
      }

      // send notification with admin
      const notificationObj = {};
      notificationObj.senderId = req?.user?.userId;
      notificationObj.receiverId = userAdminId?.dataValues?.userId;
      notificationObj.link = `/moduleSubscription`;
      notificationObj.description = `Oops! It looks like your company has unsubscribed from the ${Module?.dataValues?.linkName} module.`;
      notificationObj.heading = "New module unsubscribed";
      notificationObj.priorityId = 1;
      notificationObj.type = "Module Subscription";
      notificationObj.date = new Date();
      notificationObj.companyId = userAdminId?.companyId;
      await addNotification(notificationObj, req);
    }

    return res.status(200).json({ status: 200, data: updatedCompanyModules });
  } catch (error) {
    console.error("Error update company module subscription:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
