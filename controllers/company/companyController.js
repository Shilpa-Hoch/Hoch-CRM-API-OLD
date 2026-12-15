const { generateRandomPassword } = require("../../common/generateRandomPassword");
const { paginate } = require("../../common/pagination");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");
const {
  Company,
  User,
  Country,
  State,
  City,
  CompanyModule,
  FormMaster,
  SampleTemplate,
  EmailNotification,
  EmailNotificationFooter,
  ScreenCaptureFileUpload,
} = require("../../config/database");
const bcrypt = require("bcrypt");
const { addNotification } = require("../notification/notificationController");
const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { syncMasterData } = require("../../common/syncMasterData");

module.exports.getcompanies = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "companyId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const countryId = req?.query?.countryId;
    const stateId = req?.query?.stateId;
    const cityId = req?.query?.cityId;
    const search = req?.query?.search;

    const isPlanActive = req?.query?.isPlanActive;

    let query = {
      status: true,
    };

    if (countryId) {
      query["countryId"] = countryId;
    }
    if (stateId) {
      query["stateId"] = stateId;
    }
    if (cityId) {
      query["cityId"] = cityId;
    }

    if (isPlanActive?.toString() === "true") {
      query["isPlanActive"] = true;
    }
    if (isPlanActive?.toString() === "false") {
      query["isPlanActive"] = false;
    }

    // company name ,company id, city, state, country, address, email, admin email, contact no

    if (search) {
      query[Op.or] = [
        { companyId: { [Op.like]: "%" + search + "%" } },
        { name: { [Op.like]: "%" + search + "%" } },
        { address: { [Op.like]: "%" + search + "%" } },
        { email: { [Op.like]: "%" + search + "%" } },
        { adminEmail: { [Op.like]: "%" + search + "%" } },
        { mobileNo: { [Op.like]: "%" + search + "%" } },
        { "$countryDetail.name$": { [Op.like]: `%${search}%` } },
        { "$stateDetail.name$": { [Op.like]: `%${search}%` } },
        { "$cityDetail.name$": { [Op.like]: `%${search}%` } },
      ];
    }

    const companies = await Company.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "adminDetail",
          attributes: ["email", "isTwoFactorAuthenticateEnable", "userId"],
        },
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: State,
          as: "stateDetail",
          attributes: ["name"],
        },
        {
          model: City,
          as: "cityDetail",
          attributes: ["name"],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...companies?.rows],
      count: companies?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCompany = async (req, res) => {
  const companyId = req.params.id;
  try {
    if (!companyId) {
      return res.status(400).send({ error: "Company Id Not Found" });
    }
    let company = await Company.findOne({
      where: {
        companyId: companyId,
        status: true,
      },
      include: [
        {
          model: Country,
          as: "countryDetail",
          attributes: ["name", "currencySymbol", "currencyName"],
        },
        {
          model: State,
          as: "stateDetail",
          attributes: ["name"],
        },
        {
          model: City,
          as: "cityDetail",
          attributes: ["name"],
        },
        {
          model: CompanyModule,
          as: "modules",
          attributes: ["roleId", "isFreeTrial"],
          include: [
            {
              model: FormMaster,
              as: "moduleDetail",
              attributes: ["linkName", "roleId"],
            },
          ],
        },
      ],
    });

    const sCQuery = { activeStatus: true, status: true };

    if (company?.isAllowWindowsSCExe || company?.isAllowIOSSCExe || company?.isAllowLinuxSCExe) {
      let arrOs = [];
      if (company?.isAllowWindowsSCExe) {
        arrOs.push({ os: "Windows" });
      }
      if (company?.isAllowIOSSCExe) {
        arrOs.push({ os: "iOS" });
      }
      if (company?.isAllowLinuxSCExe) {
        arrOs.push({ os: "Linux" });
      }
      sCQuery[Op.or] = arrOs;
      // console.log("array : ", arrOs);
      const scUploadedFiles = await ScreenCaptureFileUpload.findAll({
        where: sCQuery,
        attributes: ["scFile", "os", "version"],
      });

      // Group by OS Type
      const groupedByOS = scUploadedFiles.reduce((acc, file) => {
        // console.log("file : ", file);
        const os = file?.dataValues.os || "Unknown"; // Ensure there's always a category
        if (!acc[os]) acc[os] = [];
        acc[os].push(file);
        return acc;
      }, {});

      company = company?.toJSON();
      // console.log("groupedByOS : ", groupedByOS);
      company.groupedByOS = groupedByOS;
    }

    return res.status(200).json({ status: 200, data: company });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCompanyCVLimit = async (req, res) => {
  const companyId = req?.body?.companyId;
  try {
    if (!companyId) {
      return res.status(400).send({ error: "Company Id Not Found" });
    }
    const company = await Company.findOne({
      where: {
        companyId: companyId,
        status: true,
      },
      attributes: ["cvLimit"],
    });
    return res.status(200).json({ status: 200, data: company });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllCompanies = async (req, res) => {
  try {
    const isApproved = req?.query?.approved;

    let query = {
      isActive: true,
      status: true,
    };

    if (isApproved && isApproved === "false") {
      // No filter — get all companies
    } else {
      query[Op.or] = [
        { isSignup: false }, // manually created companies
        {
          isSignup: true,
          isSignUpCompanyApprove: true, // only approved signup companies
        },
      ];
    }

    const companies = await Company.findAll({
      where: query,
      attributes: ["name", "companyId", "countryId"],
    });
    return res.status(200).json({ status: 200, data: companies });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createCompany = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const checkAlreadyExists = await User.findOne({
      where: {
        email: data?.adminEmail,
        status: true,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Admin Email is already registered." });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.logoImage?.length) {
      data.logoImage = req.files.logoImage[0].location;
    }
    if (req?.files?.logoImage2?.length) {
      data.logoImage2 = req.files.logoImage2[0].location;
    }

    const newCompany = await Company.create(data);

    if (data?.adminEmail) {
      const randomPassword = await generateRandomPassword();
      let encryptedPassword = await bcrypt.hash(randomPassword, 10);

      const companyAdmin = {
        email: data.adminEmail,
        companyId: newCompany?.companyId,
        firstName: data?.adminFirstName,
        lastName: data?.adminLastName,
        password: encryptedPassword,
        accessToken: randomPassword,
        isAdmin: true,
        isFirstLogin: true,
      };
      await User.create(companyAdmin);
      if (data?.modules?.length) {
        for (const module of JSON.parse(data?.modules)) {
          let moduleData = {
            roleId: module,
            companyId: newCompany?.companyId,
            startDate: new Date(),
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };
          await CompanyModule.create(moduleData);
        }
      }
      if (data?.freeModulesTrail !== "undefined") {
        let parsedModules = JSON.parse(data?.freeModulesTrail);

        if (Array.isArray(parsedModules) && parsedModules.length) {
          for (const module of parsedModules) {
            let moduleData = {
              roleId: module,
              companyId: newCompany?.companyId,
              isFreeTrial: true,
              startDate: new Date(),
              createdBy: req?.user?.userId,
              updatedBy: req?.user?.userId,
            };

            await CompanyModule.create(moduleData);
          }
        }
      }

      let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
        where: {
          isCrmManage: true,
          status: true,
        },
      });

      const replacements = {
        admin_email: data?.adminEmail,
        admin_password: randomPassword,
        company_logo: req?.user?.companyDetail?.logoImage,
      };

      let sampleData = await EmailNotification.findOne({
        where: {
          emailNotificationId: "Company_create_email_crmuser",
          status: true,
          isActive: true,
          companyId: req?.user?.companyId,
        },
      });

      let haveToSend = true;

      if (!sampleData) {
        sampleData = await SampleTemplate.findOne({
          where: {
            emailNotificationId: "Company_create_email_crmuser",
            isEmailMasterTemplate: false,
            status: true,
            isActive: true,
          },
        });

        let data = JSON.parse(JSON.stringify(sampleData));
        delete data.id;

        data.createdBy = data.updatedBy = req?.user?.userId;
        data.companyId = newCompany?.companyId;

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

        await sendMailFromSuperAdminOrCRMManageUser(
          req?.user?.companyId,
          data?.adminEmail,
          sampleData.subject,
          body,
          data?.email,
          "",
          (isCrmManage = 1),
          EmailNotificaitonFooter?.dataValues?.footerBody
        );
      }

      // const htmlBody = ` <!DOCTYPE html>
      //                   <html lang="en">
      //                   <head>
      //                     <meta charset="UTF-8">
      //                     <meta name="viewport" content="width=device-width, initial-scale=1.0">
      //                     <title>Welcome</title>
      //                   </head>
      //                   <body>
      //                     <p>Hello Admin,</p>
      //                     <p>Welcome to CRM! Your temporary password for the first login is: <strong>${randomPassword}
      //                 </strong></p>
      //                     <p>Please log in using this temporary password. You can change password after login with this temporary password</p>
      //                     <p>Thank you!</p>
      //                   </body>
      //                   </html>
      //                   `;

      // await sendMail(
      //   data?.adminEmail,
      //   "Company Registered Successfully",
      //   htmlBody,
      //   data?.email
      // );
    }
    // send notification to superadmin and crm manage user

    const userIds = await User.findAll({
      where: {
        [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
      },
      attributes: ["userId"],
    });

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/company`;
        notificationObj.description = `A new company, ${newCompany?.name || ""}, has been successfully registered.`;
        notificationObj.heading = "New Company Registered 🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "company";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        addNotification(notificationObj, req);
      }
    }

    await syncMasterData(newCompany?.companyId, req);
    return res.status(200).json({ status: 200, data: newCompany });
  } catch (error) {
    console.error("Error creating company:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.signupCompany = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const checkAlreadyExists = await User.findOne({
      where: {
        email: data?.adminEmail,
        status: true,
      },
    });
    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Admin Email is already registered." });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.logoImage?.length) {
      data.logoImage = req.files.logoImage[0].location;
    }
    if (req?.files?.logoImage2?.length) {
      data.logoImage2 = req.files.logoImage2[0].location;
    }
    data.isSignup = true;
    data.cvLimit = 50;
    const newCompany = await Company.create(data);

    const userIds = await User.findAll({
      where: {
        [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
      },
      attributes: ["userId"],
    });

    return res.status(200).json({ status: 200, data: newCompany });
  } catch (error) {
    console.error("Error signup company:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.approveSignupCompany = async (req, res) => {
  const companyId = req.body.companyId;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }
    if (req?.files?.logoImage?.length) {
      data.logoImage = req.files.logoImage[0].location;
    }
    if (req?.files?.logoImage2?.length) {
      data.logoImage2 = req.files.logoImage2[0].location;
    }
    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.isPlanActive = true;
    data.isSignUpCompanyApprove = true;
    data.updatedBy = req?.user?.userId;

    const updatedCompany = await Company.update(data, {
      where: {
        companyId: companyId,
      },
    }).then(async () => {
      let user = await User.update(
        {
          firstName: data?.adminFirstName,
          lastName: data?.adminLastName,
        },
        {
          where: {
            companyId: companyId,
            isAdmin: true,
          },
        }
      );
      return Company.findByPk(companyId);
    });
    if (data?.adminEmail) {
      const randomPassword = await generateRandomPassword();
      let encryptedPassword = await bcrypt.hash(randomPassword, 10);

      const companyAdmin = {
        email: data.adminEmail,
        companyId: updatedCompany?.companyId,
        firstName: data?.adminFirstName,
        lastName: data?.adminLastName,
        password: encryptedPassword,
        accessToken: randomPassword,
        isAdmin: true,
        isFirstLogin: true,
      };
      await User.create(companyAdmin);
      if (data?.modules?.length) {
        for (const module of JSON.parse(data?.modules)) {
          let moduleData = {
            roleId: module,
            companyId: updatedCompany?.companyId,
            startDate: new Date(),
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
          };
          await CompanyModule.create(moduleData);
        }
      }
      if (data?.freeModulesTrail !== "undefined") {
        let parsedModules = JSON.parse(data?.freeModulesTrail);

        if (Array.isArray(parsedModules) && parsedModules.length) {
          for (const module of parsedModules) {
            let moduleData = {
              roleId: module,
              companyId: updatedCompany?.companyId,
              isFreeTrial: true,
              startDate: new Date(),
              createdBy: req?.user?.userId,
              updatedBy: req?.user?.userId,
            };

            await CompanyModule.create(moduleData);
          }
        }
      }

      let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
        where: {
          isCrmManage: true,
          status: true,
        },
      });

      const replacements = {
        admin_email: data?.adminEmail,
        admin_password: randomPassword,
        company_logo: req?.user?.companyDetail?.logoImage,
      };

      let sampleData = await EmailNotification.findOne({
        where: {
          emailNotificationId: "Company_create_email_crmuser",
          status: true,
          isActive: true,
          companyId: req?.user?.companyId,
        },
      });

      let haveToSend = true;

      if (!sampleData) {
        sampleData = await SampleTemplate.findOne({
          where: {
            emailNotificationId: "Company_create_email_crmuser",
            isEmailMasterTemplate: false,
            status: true,
            isActive: true,
          },
        });

        let data = JSON.parse(JSON.stringify(sampleData));
        delete data.id;

        data.createdBy = data.updatedBy = req?.user?.userId;
        data.companyId = updatedCompany?.companyId;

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

        await sendMailFromSuperAdminOrCRMManageUser(
          req?.user?.companyId,
          data?.adminEmail,
          sampleData.subject,
          body,
          data?.email,
          "",
          (isCrmManage = 1),
          EmailNotificaitonFooter?.dataValues?.footerBody
        );
      }
    }
    const userIds = await User.findAll({
      where: {
        [Op.or]: [{ isSuperAdmin: true }, { userType: "crmManageUser" }],
      },
      attributes: ["userId"],
    });

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = `/company`;
        notificationObj.description = `A new company, ${updatedCompany?.name || ""}, has been successfully registered.`;
        notificationObj.heading = "New Company Registered 🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "company";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        addNotification(notificationObj, req);
      }
    }

    await syncMasterData(updatedCompany?.companyId, req);
    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error approve signup company:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.rejectSignupCompany = async (req, res) => {
  const companyId = req.body.companyId;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    data.updatedBy = req?.user?.userId;
    data.status = false;
    const updatedCompany = await Company.update(data, {
      where: {
        companyId: companyId,
      },
    }).then(() => {
      return Company.findByPk(companyId);
    });

    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error reject signup company:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCompany = async (req, res) => {
  const companyId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }
    if (req?.files?.logoImage?.length) {
      data.logoImage = req.files.logoImage[0].location;
    }
    if (req?.files?.logoImage2?.length) {
      data.logoImage2 = req.files.logoImage2[0].location;
    }
    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedCompany = await Company.update(data, {
      where: {
        companyId: companyId,
      },
    }).then(async () => {
      let user = await User.update(
        {
          firstName: data?.adminFirstName,
          lastName: data?.adminLastName,
          isAllowMultipleLogin: data?.isAllowMultipleLogin,
        },
        {
          where: {
            companyId: companyId,
            isAdmin: true,
          },
        }
      );
      return Company.findByPk(companyId);
    });
    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error update company:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCompanyDetail = async (req, res) => {
  const companyId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const company = await Company.findByPk(companyId);
    if (!company) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedCompany = await Company.update(data, {
      where: {
        companyId: companyId,
      },
    }).then(async () => {
      let user = await User.update(
        {
          firstName: data?.adminFirstName,
          lastName: data?.adminLastName,
        },
        {
          where: {
            companyId: companyId,
            isAdmin: true,
          },
        }
      );
      return Company.findByPk(companyId);
    });
    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error update company detail:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateCompanyStatus = async (req, res) => {
  try {
    const isActive = req.params.isActive;
    if (!isActive || !["true", "false"].includes(isActive)) {
      return res.status(400).send({ error: "Company Status is required/invalid" });
    }

    let companyIds = req.body.companyIds;
    const updatedCompany = await Company.update(
      { isActive: isActive, updatedBy: req?.user?.userId },
      {
        where: {
          companyId: companyIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedCompany });
  } catch (error) {
    console.error("Error update company:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
