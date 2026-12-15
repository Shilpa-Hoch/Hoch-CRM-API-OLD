const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const {
  FormAccess,
  FormMaster,
  Employee,
  User,
  sequelize,
  EmailTemplate,
  LoginHistory,
  DesignationMaster,
  Company,
  CompanyModule,
  EmployeeWorkDetail,
  SampleTemplate,
  EmailNotification,
} = require("../../config/database");
const { Op, QueryTypes, literal } = require("sequelize");
const { sendMail, replacePlaceholders } = require("../../common/sendMail");
const moment = require("moment/moment");
const { getIpAddress } = require("../../common/getIpV4Address");

const crypto = require("crypto");
const { addErrorHandling } = require("../../common/errorHandling");
const { generateRandomOTP } = require("../../common/generateRandomOTP");

module.exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!(email && password)) {
      return res.status(400).send({ error: "Enter required input" });
    }

    let user = await User.findOne({
      where: { email: email },
      include: [
        {
          model: Employee,
          as: "employeeData",
          attributes: ["isActive", "designationId", "gender", "employeeId"],
          include: [
            {
              model: DesignationMaster,
              as: "designation",
              attributes: ["designationLabelId"],
            },
            {
              model: EmployeeWorkDetail,
              as: "workDetail",
              attributes: ["workingHr", "graceTime", "shiftStartTime", "breakHr"],
            },
          ],
        },
        {
          model: Company,
          as: "companyDetail",
          attributes: [
            "logoImage",
            "logoImage2",
            "address",
            "name",
            "email",
            "mobileNo",
            "companyId",
            "isPlanActive",
            "isActive",
            "timeZone",
            "countryId",
            "dsrTime",
            "scTimeInHr",
            "scTimeInMin",
            "leavePolicy",
            "isShowSMTPAlert",
          ],
        },
      ],
    });

    if (user?.companyDetail?.isActive?.toString() === "false") {
      return res.status(400).send({ error: "Your Company is currently inactive" });
    }
    if (user && user?.employeeData && !user?.employeeData?.isActive) {
      return res.status(400).send({ error: "Your account is currently inactive" });
    }

    if (user && (await bcrypt.compare(password, user.password))) {
      const resultUser = await this.setToken(user, req);

      return res.status(200).send({ data: resultUser });
    }
    return res.status(400).send({ error: "Invalid Credentials" });
  } catch (error) {
    console.error("Login Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getLogo = async (req, res) => {
  try {
    let company = await Company.findOne({
      where: { companyId: 1 },
      attributes: ["logoImage"],
    });

    return res.status(200).send({ data: company });
  } catch (error) {
    console.error("Get Logo Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.setToken = async (user, req) => {
  try {
    // console.log(" in set Token ");
    // Generate a new session ID
    const sessionId = crypto.randomBytes(16).toString("hex");

    // Create token
    const expirationTime = new Date();
    expirationTime.setHours(23, 0, 0, 0);
    const currentTime = new Date();
    const expiresIn = Math.floor((expirationTime.getTime() - currentTime.getTime()) / 1000);

    const token = jwt.sign({ user, sessionId }, process.env.TOKEN_KEY, {
      expiresIn,
    });

    user = user.toJSON();
    user.token = token;

    // Update the session ID in the database only if the user is not an admin
    if (!user.isAdmin && !req.body?.fromScreenCapture) {
      await User.update({ currentSession: sessionId }, { where: { userId: user.userId } });
    }
    if (user?.isAdmin === true && user?.isAllowMultipleLogin === false) {
      await User.update({ currentSession: sessionId }, { where: { userId: user.userId } });
    }

    let masters = await FormMaster.findAll({
      where: { status: true },
    });

    let result = [];
    if (user?.isAdmin && !user?.isSuperAdmin) {
      let companyModules = await CompanyModule.findAll({
        where: { companyId: user?.companyId, isActive: true, status: true },
      });
      const roleIds = companyModules?.map((mod) => mod?.roleId);
      masters = await FormMaster.findAll({
        where: {
          status: true,
          [Op.or]: [{ roleId: roleIds }, { parentId: roleIds }],
        },
      });

      if (user?.companyDetail?.isPlanActive?.toString() === "false") {
        const defaultValue = await FormMaster.findAll({
          where: {
            status: true,
            isDefaultDisplay: true,
          },
        });
        let roleIds = [];
        await defaultValue?.map((mod) => {
          roleIds.push(mod?.dataValues?.parentId);
          roleIds.push(mod?.dataValues?.roleId);
          return roleIds;
        });

        masters = await FormMaster.findAll({
          where: {
            status: true,
            roleId: roleIds,
          },
        });
      }

      if (user.userType === "crmManageUser") {
        masters = await FormMaster.findAll({
          where: {
            status: true,
            isDisplayCrmManage: true,
          },
        });
      }
    }

    masters.map((master) => {
      if (master?.dataValues?.parentId === -1) {
        result.push({ parent: master?.dataValues, childs: [] });
      }
    });

    result = result.sort((a, b) => a.parent.order - b.parent.order);

    for (let masterRole of masters) {
      masterRole = masterRole?.dataValues;

      if (masterRole?.parentId !== -1) {
        const permission = await FormAccess.findOne({
          where: {
            roleId: masterRole.roleId,
            status: true,
            userId: user.userId,
            companyId: user?.companyId,
          },
        });
        if (!permission) {
          const parentIndex = result.findIndex((p) => p.parent.roleId === masterRole.parentId);

          result[parentIndex]?.childs.push({
            isAdd: "n",
            isEdit: "n",
            isView: "n",
            isDelete: "n",
            isList: "n",
            formMaster: masterRole,
          });
          if (result[parentIndex]?.childs) {
            result[parentIndex].childs = result[parentIndex]?.childs.sort((a, b) => a.formMaster.order - b.formMaster.order);
          }
        } else {
          const parentIndex = result.findIndex((p) => p.parent.roleId === masterRole.parentId);

          result[parentIndex].childs.push({
            ...permission.dataValues,
            formMaster: masterRole,
          });
          result[parentIndex].childs = result[parentIndex].childs.sort((a, b) => a.formMaster.order - b.formMaster.order);
        }
      }
    }

    if (!user?.isAdmin) {
      result = result.filter((item) => {
        const isAdminChildPresent = item.childs.some(
          (child) => child.isAdd === "y" || child.isEdit === "y" || child.isView === "y" || child.isDelete === "y" || child.isList === "y"
        );
        if (isAdminChildPresent) {
          item.childs = item.childs.filter((child) => child.isAdd === "y" || child.isEdit === "y" || child.isView === "y" || child.isDelete === "y" || child.isList === "y");
          return true;
        }
        return false;
      });
    }

    const designationName = await sequelize.query(
      `select DesignationLabels.designationLabelId,DesignationLabels.name from Users join Employees on Users.userId = Employees.userId join DesignationMasters on Employees.designationId = DesignationMasters.designationId join DesignationLabels on DesignationMasters.designationLabelId  =  DesignationLabels.designationLabelId where Users.userId = ${user.userId}`,
      {
        type: QueryTypes.SELECT,
      }
    );

    user.designation = designationName[0];
    user.modules = result;

    // Add login History
    if (!user.isAdmin) {
      const ipv4Address = getIpAddress(req);
      let userLoginData = {
        ipv4Address: ipv4Address,
        userId: user?.userId,
        loginDate: new Date(),
        companyId: user?.companyId,
      };

      if (req.body?.fromScreenCapture) {
        userLoginData["fromScreenCapture"] = true;

        user["timerHtml"] = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Timer</title>
<style>
  body {
    font-family: Arial, sans-serif;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    margin: 0;
    background-color: #f0f0f0;
  }
  #timer {
    font-size: 2em;
  }
</style>
</head>
<body>
<h3> Timer </h3>
<div id="timer">00:00:00</div>
</body>
</html>
`;
      }

      await LoginHistory.create(userLoginData);
    }

    return user;
    // return res.status(200).send({ data: user });
  } catch (error) {
    console.error("Login Error :", error);
    let newErr = addErrorHandling(req, error);
    // return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.checkLogin = async (req, res) => {
  try {
    const { email } = req.body;
    let isFirstLogin = true;
    if (!email) {
      return res.status(400).send({ error: "All input is required" });
    }

    let user = await User.findOne({
      where: { email: email },
      attributes: ["userId", "companyId", "isTwoFactorAuthenticateEnable", "status"],
      include: [
        {
          model: Employee,
          as: "employeeData",
          attributes: ["isActive", "designationId", "gender", "employeeId"],
        },
        {
          model: Company,
          as: "companyDetail",
          attributes: ["logoImage", "logoImage2", "address", "name", "email", "mobileNo", "companyId", "isPlanActive", "isActive"],
        },
      ],
    });

    if (!user) {
      return res.status(400).send({ error: "Invalid Email" });
    }
    if (user?.companyDetail?.isActive?.toString() === "false") {
      return res.status(400).send({ error: "Your Company is currently inactive" });
    }
    if (user && user?.employeeData && !user?.employeeData?.isActive) {
      return res.status(400).send({ error: "Your account is currently inactive" });
    }

    const loginFound = await LoginHistory.findOne({
      where: {
        userId: user?.userId,
        [Op.and]: literal("DATE(loginDate) = CURDATE()"), // Compare only the date part
      },
    });
    if (loginFound) {
      isFirstLogin = false;
    }
    user.isFirstLogin = isFirstLogin;
    return res.status(200).send({ data: user });
  } catch (error) {
    console.error("Check Login Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.sendMail = async (req, res) => {
  try {
    const data = req.body;
    // data.body = data.body.replace("#firstname#", "Shilpa Jasani");
    // const emailTemplate = await EmailTemplate.findOne({
    //   where: {
    //     templateStatus: true,
    //     templateId: "welcome_employee",
    //     companyId: req?.user?.companyId,
    //   },
    // });
    // const replacements = {
    //   firstname: "Shilpa Jasani",
    // };
    // const body = replacePlaceholders(emailTemplate?.body, replacements);
    // let result = await sendMail(
    //   req?.user?.companyId,
    //   data.to,
    //   data.subject,
    //   body
    // );

    // Check for an existing email template for the company
    let sampleData = await EmailTemplate.findOne({
      where: {
        templateStatus: true,
        templateId: "welcome_employee",
        companyId: req?.user?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "welcome_employee",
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
        companyId: req?.user?.companyId,
      };

      // // Clone and create a company-specific template
      // let data = JSON.parse(JSON.stringify(sampleData));
      // delete data.id;
      // data.createdBy = data.updatedBy = req?.user?.userId;
      // data.companyId = req?.user?.companyId;

      // const ipv4Address = getIpAddress(req);
      // data.ipAddress = ipv4Address;

      sampleData = await EmailTemplate.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);
      sendMail(req?.user?.companyId, data.to, data.subject, body, sampleData?.cc, sampleData?.bcc);
    }

    return res.status(200).json({ message: "Mail Send" });
  } catch (error) {
    console.error("Login Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.logout = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).send({ error: "User is required" });
    }

    let user = await User.findOne({ where: { userId: userId } });
    if (!user) {
      return res.status(404).send({
        status: 404,
        error: "User not found",
      });
    }

    // Clear the session ID only if the user is not an admin

    if (user?.isAdmin === true && user?.isAllowMultipleLogin === false) {
      await User.update({ currentSession: null }, { where: { userId: userId } });
    }
    if (!user?.isAdmin) {
      await User.update({ currentSession: null }, { where: { userId: userId } });
      // const currentDate = moment().format("YYYY-MM-DD");
      // const attendance = await Attendance.findOne({
      //   where: {
      //     userId: userId,
      //     loginTime: {
      //       [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
      //       [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
      //     },
      //   },
      // });
      // if (attendance) {
      //   attendance.logoutTime = new Date();
      //   attendance.save();
      // }

      // update logout Date in login history
      const currentDate = moment().format("YYYY-MM-DD");
      const loginHistoryDetail = await LoginHistory.findOne({
        where: {
          userId: userId,
          loginDate: {
            [Op.gte]: currentDate, // Use greater than or equal to (Op.gte) for the current date
            [Op.lt]: moment(currentDate).add(1, "days").toDate(), // Use less than (Op.lt) for the next day's date
          },
          logoutDate: { [Op.eq]: null },
        },
      });

      if (loginHistoryDetail) {
        loginHistoryDetail.logoutDate = new Date();
        loginHistoryDetail.save();
      }
    }
    return res.status(200).send({ data: "Logout" });
  } catch (error) {
    console.error("Logout Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.changePassword = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.email && data.password)) {
      return res.status(400).send({ status: 400, message: "All input is required" });
    }

    let user = await User.findOne({
      where: { email: data.email },
    });

    if (!user) {
      return res.status(400).send({ status: 400, message: "User not found" });
    }

    let encryptedPassword = await bcrypt.hash(data.password, 10);
    user.password = encryptedPassword;

    if (user?.isFirstLogin?.toString() === "true") {
      user.isFirstLogin = false;
    }

    await user.save();

    return res.status(200).send({
      status: 200,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change Password Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.sendOTP = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.email)) {
      return res.status(400).send({ status: 400, error: "email is required" });
    }

    let user = await User.findOne({
      where: { email: data.email },
    });

    if (!user) {
      return res.status(404).send({ status: 404, error: "User not found" });
    }

    const newOtp = await generateRandomOTP(6);
    const expirationTime = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    if (user) {
      user.otp = newOtp;
      user.expirationTime = expirationTime;

      await user.save();

      const userName = user?.firstName + " " + user?.lastName;

      await this.sendOTPMail(user, newOtp, userName);
      user = user.toJSON();
      delete user.otp;

      return res.status(200).send({
        status: 200,
        message: "OTP sent. Please check your email.",
        data: user,
      });
    }
  } catch (error) {
    console.error("Send OTP Error :", error);

    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.verifyOTP = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.email && data.otp)) {
      return res.status(400).send({ status: 400, error: "email is required" });
    }
    let isCheckExpiration = data.isCheckExpiration || false;

    // verify OTP

    let user = await User.findOne({
      where: { email: data?.email, otp: data?.otp, status: true },
      include: [
        {
          model: Employee,
          as: "employeeData",
          attributes: ["isActive", "designationId", "gender", "employeeId"],
          include: [
            {
              model: DesignationMaster,
              as: "designation",
              attributes: ["designationLabelId"],
            },
            {
              model: EmployeeWorkDetail,
              as: "workDetail",
              attributes: ["workingHr", "graceTime", "shiftStartTime", "breakHr"],
            },
          ],
        },
        {
          model: Company,
          as: "companyDetail",
          attributes: [
            "logoImage",
            "logoImage2",
            "address",
            "name",
            "email",
            "mobileNo",
            "companyId",
            "isPlanActive",
            "isActive",
            "timeZone",
            "countryId",
            "dsrTime",
            "scTimeInHr",
            "scTimeInMin",
            "leavePolicy",
            "isShowSMTPAlert",
          ],
        },
      ],
    });
    if (!user) {
      return res.status(400).send({ status: 400, error: "Invalid OTP" });
    }

    if (isCheckExpiration) {
      const currentTimestamp = new Date();
      if (user.expirationTime > currentTimestamp) {
        const resultUser = await this.setToken(user, req);
        return res.status(200).send({ status: 200, error: "OTP verified", data: resultUser });
      } else {
        return res.status(400).send({ status: 410, error: "OTP Expired" });
      }
    } else {
      const resultUser = await this.setToken(user, req);
      return res.status(200).send({ status: 200, error: "OTP verified", data: resultUser });
    }
  } catch (error) {
    console.error("Verify OTP Error :", error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.sendOTPMail = async (user, otp, userName) => {
  try {
    const company = await Company.findOne({
      where: { companyId: user?.companyId },
    });
    let sampleData = await EmailNotification.findOne({
      where: {
        isActive: true,
        status: true,
        emailNotificationId: "Two_FactorAuthentication",
        companyId: user?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Two_FactorAuthentication",
          status: true,
          isActive: true,
        },
      });

      let sendData = {
        emailNotificationId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        isActive: 1,
        status: 1,
        createdBy: user?.userId,
        updatedBy: user?.userId,
        companyId: user?.companyId,
      };

      sampleData = await EmailNotification.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }
    const replacements = {
      employee_name: userName,
      company_logo: company?.logoImage,
      company_name: company?.name,
      otp: otp,
    };

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMail(user?.companyId, user?.email, sampleData.subject, body, sampleData?.cc, sampleData?.bcc);
    }

    return;
  } catch (error) {
    console.error("Login Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
