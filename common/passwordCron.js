const { User, Company, SampleTemplate, EmailNotification, CronSetting } = require("../config/database");
const { generateRandomPassword } = require("./generateRandomPassword");
const { sendRandomPasswordMail, replacePlaceholders } = require("./sendMail");
const bcrypt = require("bcrypt");
const { addCronErrorHandling } = require("./errorHandling");
const { addCronHistory } = require("./addCronHistory");

module.exports.setRandomPasswordForAdmin = async (companyId, cronName) => {
  let startTime = new Date();

  try {
    // let adminEmails = ["artihoch23@gmail.com"];
    let adminEmails = ["nitinmaster84@gmail.com", "sales@ihochinfotech.com"];

    const companies = await Company.findAll({
      where: { companyId: companyId, status: true, isActive: true },
      include: [
        {
          required: false,
          model: CronSetting,
          as: "cronSettings",
          attributes: ["name", "companyId", "activeStatus"],
          where: {
            name: "Set random password for admin",
            activeStatus: true,
          },
        },
      ],
    });
    let logoImage = "";
    let company_name = "";
    let other_logoImage = "";
    let other_company_name = "";
    for (const company of companies) {
      let query = { status: true };

      const isCronRunAdmin = company.cronSettings.find((val) => val.name === "Set random password for admin" && val.activeStatus === true);

      query["isAdmin"] = true;

      if (company.companyId !== 1) {
        adminEmails = await User.findAll({
          where: { isAdmin: true, companyId: company.companyId },
          attributes: ["email"],
        });
        other_logoImage = company?.dataValues?.logoImage;
        other_company_name = company?.dataValues?.name;
        adminEmails = adminEmails?.map((val) => val?.dataValues?.email);
        if (company?.companyId === 2) {
          adminEmails.push("nitinmaster84@gmail.com");
        }
      } else {
        logoImage = company?.dataValues?.logoImage;
        company_name = company?.dataValues?.name;
        other_logoImage = company?.dataValues?.logoImage;
        other_company_name = company?.dataValues?.name;
      }

      const users = await User.findAll({
        where: { ...query, companyId: company?.companyId },
      });

      await this.setRandomPasswordInUsers(users, adminEmails, logoImage, company_name, other_logoImage, other_company_name, false, isCronRunAdmin);
    }

    console.log("=============== Random password for admin set successfully! =============== ", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");
  } catch (error) {
    console.error("Error Random password set:", error);
    let newErr = addCronErrorHandling(companyId, "Set random password for admin", error);
    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);
  }
};

module.exports.setRandomPasswordForUser = async (companyId, cronName) => {
  let startTime = new Date();

  try {
    // let adminEmails = ["artihoch23@gmail.com"];
    let adminEmails = ["nitinmaster84@gmail.com", "sales@ihochinfotech.com"];

    const companies = await Company.findAll({
      where: { companyId: companyId, status: true, isActive: true },

      include: [
        {
          required: false,
          model: CronSetting,
          as: "cronSettings",
          attributes: ["name", "companyId", "activeStatus"],
          where: {
            name: "Set random password for all users",
            activeStatus: true,
          },
        },
      ],
    });
    let logoImage = "";
    let company_name = "";
    let other_logoImage = "";
    let other_company_name = "";
    for (const company of companies) {
      let query = { status: true };

      const isCronRunUser = company.cronSettings.find((val) => val.name === "Set random password for all users" && val.activeStatus === true);

      query["isAdmin"] = false;

      if (company.companyId !== 1) {
        adminEmails = await User.findAll({
          where: { isAdmin: true, companyId: company.companyId },
          attributes: ["email"],
        });
        other_logoImage = company?.dataValues?.logoImage;
        other_company_name = company?.dataValues?.name;
        adminEmails = adminEmails?.map((val) => val?.dataValues?.email);
        if (company?.companyId === 2) {
          adminEmails.push("nitinmaster84@gmail.com");
        }
      } else {
        logoImage = company?.dataValues?.logoImage;
        company_name = company?.dataValues?.name;
        other_logoImage = company?.dataValues?.logoImage;
        other_company_name = company?.dataValues?.name;
      }

      const users = await User.findAll({
        where: { ...query, companyId: company?.companyId },
      });

      await this.setRandomPasswordInUsers(users, adminEmails, logoImage, company_name, other_logoImage, other_company_name, isCronRunUser, false);
    }

    console.log("=============== Random password for users set successfully! =============== ", companyId);
    addCronHistory(companyId, cronName, startTime, new Date(), "success");

    // }
  } catch (error) {
    console.error("Error Random password set:", error);

    addCronHistory(companyId, cronName, startTime, new Date(), "fail", error);

    let newErr = addCronErrorHandling(companyId, cronName, error);
  }
};

module.exports.setRandomPasswordInUsers = async (users, adminEmails, logoImage, company_name, other_logoImage, other_company_name, isCronRunUser, isCronRunAdmin) => {
  try {
    let userlist = ``;
    let adminPassword = ``;
    for (const user of users) {
      user.accessToken = generateRandomPassword();
      if (user?.isAdmin) {
        adminPassword += `<li style="list-style:none">${user.firstName} ${user?.lastName ? user.lastName : ""}:  ${user.email}  ${user.accessToken}</li>`;
      } else {
        let userDetail = `<li style="list-style:none">${user.firstName} ${user?.lastName ? user.lastName : ""}:  ${user.email}  ${user.accessToken}</li>`;

        userlist += `<li style="list-style:none">${user.firstName} ${user?.lastName ? user.lastName : ""}:  ${user.email}  ${user.accessToken}</li>`;

        if (isCronRunUser) {
          await this.sendRegeneratePasswordUserMailToEmployee(user.firstName + " " + user?.lastName, userDetail, user.email, other_logoImage, other_company_name);
        }
      }

      let encryptedPassword = await bcrypt.hash(user.accessToken, 10);
      user.password = encryptedPassword;

      await user.save();
    }

    if (userlist != "" && isCronRunUser) {
      // Send user Credential mail
      console.log("all user mail send ", userlist);
      await this.sendRegeneratePasswordUserMail(userlist, adminEmails, logoImage, company_name);
    }
    if (adminPassword != "" && isCronRunAdmin) {
      // Send Admin Credential mail
      console.log("admin mail send ", adminPassword);

      await this.sendRegeneratePasswordAdminMail(adminPassword, adminEmails, logoImage, company_name);
    }
  } catch (error) {
    console.error("Error Random password set to users:", error);
  }
};

module.exports.sendRegeneratePasswordUserMail = async (userlist, adminEmails, logoImage, company_name) => {
  try {
    // Send user Credential mail

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "user_password_crmuser",
        isCrmManageNotification: true,
      },
    });
    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "user_password_crmuser",
          isEmailMasterTemplate: false,
          isCrmManageNotification: true,
        },
      });
    }

    for (const adminEmail of adminEmails) {
      const replacements = {
        password_list: userlist,
        company_logo: logoImage,
        company_name: company_name,
      };

      const body = replacePlaceholders(sampleData.body, replacements);

      await sendRandomPasswordMail(adminEmail, sampleData?.subject, body);
    }
  } catch (error) {
    console.error("Error Random password set to users:", error);
  }
};

module.exports.sendRegeneratePasswordAdminMail = async (adminPassword, adminEmails, logoImage, company_name) => {
  try {
    // Send Admin Credential mail

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "admin_password_crmuser",
        isCrmManageNotification: true,
      },
    });
    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "admin_password_crmuser",
          isEmailMasterTemplate: false,
          isCrmManageNotification: true,
        },
      });
    }

    for (const adminEmail of adminEmails) {
      const replacements = {
        password_list: adminPassword,
        company_logo: logoImage,
        company_name: company_name,
      };

      const body = replacePlaceholders(sampleData.body, replacements);

      await sendRandomPasswordMail(adminEmail, sampleData?.subject, body);
    }
  } catch (error) {
    console.error("Error Random password set sendRegeneratePasswordAdminMail:", error);
  }
};

module.exports.sendRegeneratePasswordUserMailToEmployee = async (employee_name, userlist, userEmail, logoImage, company_name) => {
  try {
    // Send user Credential mail
    // console.log(" =========== user email ========== ", userlist);
    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "employee_password_crmuser",
        isCrmManageNotification: true,
      },
    });
    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "employee_password_crmuser",
          isEmailMasterTemplate: false,
          isCrmManageNotification: true,
        },
      });
    }

    const replacements = {
      password_list: userlist,
      company_logo: logoImage,
      company_name: company_name,
      employee_name: employee_name,
    };

    const body = replacePlaceholders(sampleData.body, replacements);

    await sendRandomPasswordMail(userEmail, sampleData?.subject, body);
  } catch (error) {
    console.error("Error Random password set to users send mail to employee:", error);
  }
};
