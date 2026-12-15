const { addErrorHandling } = require("../../common/errorHandling");
const { User, EmailNotificationFooter } = require("../../config/database");

module.exports.getFooterDetails = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "emailNotificationFooterId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    const getFooterFor = req?.query?.getFooterFor;

    let order = [sort, sortOrder];

    let query = {
      status: true,
    };

    if (getFooterFor === "isCrmManage") {
      query["isCrmManage"] = true;
    }

    if (getFooterFor === "isAdmin") {
      query["isAdmin"] = true;
    }

    if (getFooterFor === "isEmployee") {
      query["isEmployee"] = true;
    }

    const emailNotificationFooters = await EmailNotificationFooter.findAll({
      where: query,
      include: [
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
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      data: emailNotificationFooters,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getFooterDetail = async (req, res) => {
  const emailNotificationFooterId = req.params.id;
  try {
    if (!emailNotificationFooterId) {
      return res.status(400).send({ error: "sample emailNotificationFooter Id Not Found" });
    }
    const emailNotificationFooter = await EmailNotificationFooter.findOne({
      where: {
        emailNotificationFooterId: emailNotificationFooterId,
        status: true,
      },
    });
    return res.status(200).json({ status: 200, data: emailNotificationFooter });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createFooter = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;

    const newData = await EmailNotificationFooter.create(data);
    return res.status(200).json({ status: 200, data: newData });
  } catch (error) {
    console.error("Error creating email footer:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateFooter = async (req, res) => {
  const emailNotificationFooterId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }
    const emailNotificationFooter = await EmailNotificationFooter.findByPk(emailNotificationFooterId);
    if (!emailNotificationFooter) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedEmailNotificationFooter = await EmailNotificationFooter.update(data, {
      where: {
        emailNotificationFooterId: emailNotificationFooterId,
      },
    }).then(() => {
      return EmailNotificationFooter.findByPk(emailNotificationFooterId);
    });
    return res.status(200).json({ status: 200, data: updatedEmailNotificationFooter });
  } catch (error) {
    console.error("Error update email footer:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteFooter = async (req, res) => {
  const emailNotificationFooterId = req.params.id;
  try {
    const emailNotificationFooter = await EmailNotificationFooter.findByPk(emailNotificationFooterId);
    if (!emailNotificationFooter) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedHoliday = await EmailNotificationFooter.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          emailNotificationFooterId: emailNotificationFooterId,
        },
      }
    ).then(() => {
      return EmailNotificationFooter.findByPk(emailNotificationFooterId);
    });
    return res.status(200).json({ status: 200, data: updatedHoliday });
  } catch (error) {
    console.error("Error delete emailNotificationFooter:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
