const { AdditionalAllowance, User, AdditionalAllowanceDetail } = require("../../config/database");
const { paginate } = require("../../common/pagination");
const { Op } = require("sequelize");
const moment = require("moment/moment");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getAdditionalAllowances = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "additionalAllowanceId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const userId = req?.query?.userId;

    const allowanceStatus = req?.query?.allowanceStatus;
    const paymentStatus = req?.query?.paymentStatus;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    // query["paymentDate"] = {
    //   [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
    //   [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    // };

    if (userId) {
      query["userId"] = userId;
    }

    if (allowanceStatus) {
      query["allowanceStatus"] = allowanceStatus;
    }

    if (paymentStatus) {
      query["paymentStatus"] = paymentStatus;
    }

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const additionalAllowances = await AdditionalAllowance.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: AdditionalAllowanceDetail,
          as: "additionalAllowanceDetails",
          attributes: ["amount", "name", "additionalAllowanceDetailId", "otherAllowanceMasterId", "additionalDocument"],
          where: {
            status: true,
          },
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...additionalAllowances?.rows],
      count: additionalAllowances?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAdditionalAllowance = async (req, res) => {
  const additionalAllowanceId = req.params.id;
  try {
    if (!additionalAllowanceId) {
      return res.status(400).send({ error: "AdditionalAllowance Id Not Found" });
    }
    const company = await AdditionalAllowance.findOne({
      where: {
        additionalAllowanceId: additionalAllowanceId,
        status: true,
      },
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
        {
          model: AdditionalAllowanceDetail,
          as: "additionalAllowanceDetails",
          attributes: ["amount", "name", "additionalAllowanceDetailId", "otherAllowanceMasterId", "additionalDocument"],
          where: {
            status: true,
          },
        },
      ],
    });
    return res.status(200).json({ status: 200, data: company });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createAdditionalAllowance = async (req, res) => {
  try {
    let data = req.body;
    if (!req?.body) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.createdBy = data.updatedBy = req?.user?.userId;

    const newAdditionalAllowances = await AdditionalAllowance.create(data);

    const additionalData = JSON.parse(data?.additionalAllownaces);

    if (additionalData?.length) {
      for (let [index, addData] of additionalData.entries()) {
        const fieldName = `additionalDocument_${index}`;
        if (req?.files?.[fieldName]?.length) {
          const document = req.files[fieldName][0]; // Access the first file in the array
          addData.additionalDocument = document?.location;
        }
        addData.additionalAllowanceId = newAdditionalAllowances?.additionalAllowanceId;
        addData.createdBy = addData.updatedBy = req?.user?.userId;
        addData.companyId = req?.user?.companyId;

        const newAdditionalAllowancesDetails = await AdditionalAllowanceDetail.create(addData);
      }
    }

    // if (data?.additionalAllownaces?.length) {
    //   for (let addData of data?.additionalAllownaces) {
    //     addData["additionalAllowanceId"] =
    //       newAdditionalAllowances?.additionalAllowanceId;
    //     addData["createdBy"] = req?.user?.userId;
    //     addData["updatedBy"] = req?.user?.userId;
    //     addData["companyId"] = req?.user?.companyId;

    //     const newAdditionalAllowancesDetails =
    //       await AdditionalAllowanceDetail.create(addData);
    //   }

    //   return res
    //     .status(200)
    //     .json({ status: 200, data: newAdditionalAllowances });
    // }

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error creating additional allowance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateAdditionalAllowance = async (req, res) => {
  const additionalAllowanceId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const additionalAllowance = await AdditionalAllowance.findByPk(additionalAllowanceId);
    if (!additionalAllowance) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedAdditionalAllowance = await AdditionalAllowance.update(data, {
      where: {
        additionalAllowanceId: additionalAllowanceId,
      },
    }).then(() => {
      return AdditionalAllowance.findByPk(additionalAllowanceId);
    });
    const additionalData = JSON.parse(data?.additionalAllownaces);

    if (additionalData?.length) {
      for (let [index, detail] of additionalData.entries()) {
        const fieldName = `additionalDocument_${index}`;
        if (req?.files?.[fieldName]?.length) {
          const document = req.files[fieldName][0]; // Access the first file in the array
          detail.additionalDocument = document?.location;
        }
        if (detail?.additionalAllowanceDetailId) {
          detail.updatedBy = req?.user?.userId;
          updatedData = await AdditionalAllowanceDetail.update(detail, {
            where: {
              additionalAllowanceDetailId: detail?.additionalAllowanceDetailId,
            },
          });
        } else {
          detail.additionalAllowanceId = additionalAllowanceId;
          detail.companyId = req?.user?.companyId;
          detail.createdBy = detail.updatedBy = req?.user?.userId;

          let newData = await AdditionalAllowanceDetail.create(detail);
        }
      }
    }

    return res.status(200).json({ status: 200, data: updatedAdditionalAllowance });
  } catch (error) {
    console.error("Error update additionalAllowance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateAdditionalAllowanceStatus = async (req, res) => {
  const additionalAllowanceId = req.params.id;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    const additionalAllowance = await AdditionalAllowance.findByPk(additionalAllowanceId);
    if (!additionalAllowance) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedAdditionalAllowance = await AdditionalAllowance.update(data, {
      where: {
        additionalAllowanceId: additionalAllowanceId,
      },
    }).then(() => {
      return AdditionalAllowance.findByPk(additionalAllowanceId);
    });

    return res.status(200).json({ status: 200, data: updatedAdditionalAllowance });
  } catch (error) {
    console.error("Error update additionalAllowance status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteAdditionalAllowance = async (req, res) => {
  const additionalAllowanceDetailId = req.params.id;
  try {
    const additionalAllowance = await AdditionalAllowanceDetail.findByPk(additionalAllowanceDetailId);
    if (!additionalAllowance) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedAdditionalAllowance = await AdditionalAllowanceDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          additionalAllowanceDetailId: additionalAllowanceDetailId,
        },
      }
    ).then(() => {
      return AdditionalAllowanceDetail.findByPk(additionalAllowanceDetailId);
    });
    return res.status(200).json({ status: 200, data: updatedAdditionalAllowance });
  } catch (error) {
    console.error("Error delete additionalAllowance:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
