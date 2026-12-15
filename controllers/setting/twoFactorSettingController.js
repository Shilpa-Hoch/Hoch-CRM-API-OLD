const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { User } = require("../../config/database");

module.exports.getAllUsersTwoFactorAuthentication = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "userId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    let search = req?.query?.search;

    let order = [sort, sortOrder];

    const authUser = req?.user;
    let query = {
      status: true,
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
      attributes: ["userId", "firstName", "lastName", "email", "isTwoFactorAuthenticateEnable"],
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

module.exports.updateTwoFactorAuthenticationStatus = async (req, res) => {
  try {
    const isTwoFactorAuthenticateEnable = req.body.isTwoFactorAuthenticateEnable;
    if (!isTwoFactorAuthenticateEnable || !["true", "false"].includes(isTwoFactorAuthenticateEnable)) {
      return res.status(400).send({
        error: "Two Factor Authentication Status is required/invalid",
      });
    }

    let userIds = req.body.userIds;

    const updatedCronSetting = await User.update(
      {
        isTwoFactorAuthenticateEnable: isTwoFactorAuthenticateEnable,
        updatedBy: req?.user?.userId,
      },
      {
        where: {
          userId: userIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedCronSetting });
  } catch (error) {
    console.error("Error update Two Factor Authenticate status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
