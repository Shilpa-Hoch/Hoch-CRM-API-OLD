const nodemailer = require("nodemailer");
const { EmailHistory, User, CompanySMTPDetail } = require("../config/database");
require("dotenv").config();

const createTransporter = (companySMTPDetail) => {
  let port = companySMTPDetail?.dataValues?.port || process.env.SEND_MAIL_PORT;
  return nodemailer.createTransport({
    host: companySMTPDetail?.dataValues?.host || process.env.SEND_MAIL_HOST,
    port: port,
    auth: {
      user: companySMTPDetail?.dataValues?.fromUserMail || process.env.SEND_MAIL,
      pass: companySMTPDetail?.dataValues?.fromUserPassword || process.env.SEND_MAIL_PASSWORD,
    },
    secure: port == 465 ? true : false, // TLS must be enabled for port 587
    tls: {
      rejectUnauthorized: false,
    },
  });
};

module.exports.sendMail = async (companyId, to, subject, body, cc, bcc, isCrmManage, footer) => {
  console.log(companyId, "companyId", to, "to");

  let companySMTPDetail = await CompanySMTPDetail.findOne({
    where: { companyId: companyId, status: true },
  });
  // console.log("companySMTPDetail : ", companySMTPDetail?.dataValues);

  let user = await User.findOne({ where: { email: to } });

  let emailBody = isCrmManage == 1 ? body.replace("#footer#", footer) : body;

  let data = {
    userId: user?.userId,
    companyId: companyId,
    toEmailId: to,
    fromEmailId: companySMTPDetail?.dataValues?.fromUserMail || process.env.SEND_MAIL,
    subject: subject,
    bcc: bcc,
    cc: cc,
    body: emailBody,
  };

  if ((companySMTPDetail?.dataValues?.fromUserMail && companySMTPDetail?.dataValues?.fromUserPassword) || (process.env.SEND_MAIL && process.env.SEND_MAIL_PASSWORD)) {
    let transporter = createTransporter(companySMTPDetail);

    let mailData = {
      from: companySMTPDetail?.dataValues?.fromUserMail || process.env.SEND_MAIL,
      to: to,
      subject: subject,
      bcc: bcc,
      cc: cc,
      html: emailBody,
    };

    transporter.sendMail(mailData, async (error, info) => {
      if (error) {
        data["sendStatus"] = "failed";
        await EmailHistory.create(data);
        return console.log(error);
      }
      data["sendStatus"] = "success";
      await EmailHistory.create(data);
      return info;
    });
  } else {
    return "Email credentials not found";
  }
};

module.exports.sendMailFromSuperAdminOrCRMManageUser = async (companyId, to, subject, body, cc, bcc, isCrmManage, footer) => {
  console.log("in send mail from SA function : ", companyId, "companyId", to, "to");

  let user = await User.findOne({ where: { email: to } });

  let emailBody = isCrmManage == 1 ? body.replace("#footer#", footer) : body;

  let data = {
    userId: user?.userId,
    companyId: companyId,
    toEmailId: to,
    fromEmailId: process.env.SEND_MAIL,
    subject: subject,
    bcc: bcc,
    cc: cc,
    body: emailBody,
  };

  if (process.env.SEND_MAIL && process.env.SEND_MAIL_PASSWORD) {
    // let transporter = createTransporter(companySMTPDetail);

    const transporter = nodemailer.createTransport({
      host: process.env.SEND_MAIL_HOST,
      port: process.env.SEND_MAIL_PORT,
      auth: {
        user: process.env.SEND_MAIL,
        pass: process.env.SEND_MAIL_PASSWORD,
      },
      // secure: false, // TLS must be enabled for port 587
      secure: process.env.SEND_MAIL_PORT == 465 ? true : false, // TLS must be enabled for port 587
      tls: {
        rejectUnauthorized: false,
      },
    });

    let mailData = {
      from: process.env.SEND_MAIL,
      to: to,
      subject: subject,
      bcc: bcc,
      cc: cc,
      html: emailBody,
    };

    transporter.sendMail(mailData, async (error, info) => {
      if (error) {
        data["sendStatus"] = "failed";
        await EmailHistory.create(data);
        return console.log(error);
      }
      data["sendStatus"] = "success";
      await EmailHistory.create(data);
      return info;
    });
  } else {
    return "Email credentials not found";
  }
};
module.exports.sendRandomPasswordMail = async (to, subject, body, cc, bcc) => {
  if (process.env.SEND_MAIL && process.env.SEND_MAIL_PASSWORD) {
    let mailData = {
      from: process.env.SEND_MAIL,
      to: to, // list of receivers
      subject: subject,
      bcc: bcc,
      cc: cc,
      html: body,
    };

    const transporter = nodemailer.createTransport({
      port: process.env.SEND_MAIL_PORT, // true for 465, false for other ports
      host: process.env.SEND_MAIL_HOST,
      auth: {
        user: process.env.SEND_MAIL,
        pass: process.env.SEND_MAIL_PASSWORD,
      },
      // secure: true,
      secure: process.env.SEND_MAIL_PORT == 465 ? true : false, // TLS must be enabled for port 587
      tls: {
        rejectUnauthorized: false,
      },
    });
    transporter.sendMail(mailData, (error, info) => {
      if (error) {
        return console.log(error);
      }
      return info;
      // res.status(200).send({ message: "Mail send", messageId: info.messageId });
    });
  } else {
    return "Email credentials not found";
  }
};

module.exports.replacePlaceholders = (template, replacements) => {
  let result = template;
  for (const key in replacements) {
    if (replacements.hasOwnProperty(key)) {
      const placeholder = `#${key}#`;
      result = result.replace(new RegExp(placeholder, "g"), replacements[key]);
    }
  }
  return result;
};
