const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { User, Company } = require("../../config/database");
const { setRandomPasswordInUsers } = require("../../common/passwordCron");
const crypto = require("crypto");

module.exports.getUsersCredentials = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "userId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let search = req?.query?.search;

    let order = [sort, sortOrder];

    const authUser = req?.user;
    let query = {
      status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [
        { userId: { [Op.like]: "%" + search + "%" } },
        { firstName: { [Op.like]: "%" + search + "%" } },
        { lastName: { [Op.like]: "%" + search + "%" } },
        { email: { [Op.like]: "%" + search + "%" } },
      ];
    }

    const users = await User.findAll({
      distinct: true,
      where: query,
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      data: users,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.generateUsersCredentials = async (req, res) => {
  try {
    let adminEmails = ["nitinmaster84@gmail.com", "sales@ihochinfotech.com"];
    // let adminEmails = ["artihoch23@gmail.com"];

    let logoImage = "";
    let company_name = "";
    let other_logoImage = "";
    let other_company_name = "";

    const userIds = req?.body?.userIds;
    const company = await Company.findOne({
      where: { companyId: req?.user?.companyId },
    });
    let query = { status: true };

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
      where: { ...query, companyId: company?.companyId, userId: userIds },
    });

    await setRandomPasswordInUsers(users, adminEmails, logoImage, company_name, other_logoImage, other_company_name, true);

    const sessionId = crypto.randomBytes(16).toString("hex");

    await User.update(
      { currentSession: sessionId },
      {
        where: {
          companyId: company.companyId,
          status: true,
          isAdmin: false,
          userId: userIds,
        },
      }
    );

    return res.status(200).json({
      status: 200,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
