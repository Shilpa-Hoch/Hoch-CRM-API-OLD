const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const moment = require("moment/moment");
const { Invoice, User, Supplier, Client, Unit, Tds, Percentage, InvoiceDetail } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getInvoices = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "invoiceId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const unitId = req.query.unitId;
    const clientId = req.query.clientId;
    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;
    const supplierId = req.query.supplierId;
    const authUser = req?.user;

    let order = [sort, sortOrder];

    let query = {
      status: true,
      companyId: authUser.companyId,
    };

    if (unitId) {
      query["unitId"] = unitId;
    }

    if (clientId) {
      query["clientId"] = clientId;
    }

    if (supplierId) {
      query["supplierId"] = supplierId;
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    const invoices = await Invoice.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Supplier,
          as: "supplierDetail",
          attributes: ["supplierCompanyName", "supplierId"],
        },
        {
          model: Client,
          as: "clientDetail",
          attributes: ["clientCompanyName", "clientId"],
        },
        {
          model: Unit,
          as: "unitDetail",
          attributes: ["unitName", "unitId"],
        },
        {
          model: Tds,
          as: "tdsDetail",
          attributes: ["tdsSection", "percentageId"],
          include: [
            {
              model: Percentage,
              as: "percentageDetail",
              attributes: ["percentage"],
            },
          ],
        },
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
      page: page,
      pageSize: pageSize,
      data: [...invoices?.rows],
      count: invoices?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getInvoice = async (req, res) => {
  const invoiceId = req?.params?.id;
  try {
    const authUser = req?.user;

    let query = {
      status: true,
      companyId: authUser.companyId,
      invoiceId: invoiceId,
    };

    const invoice = await Invoice.findOne({
      where: query,
      include: [
        {
          model: InvoiceDetail,
          as: "invoiceDetails",
          where: { status: true },
          required: false,
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: invoice,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createInvoice = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    // Generate a unique invoiceId based on current date and time
    const now = new Date();
    const dateStr = now.toISOString().replace(/[-:.TZ]/g, ""); // Format: YYYYMMDDHHMMSS

    data.invoiceId = dateStr;

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    if (req?.files?.invoiceFile?.length) {
      data.invoiceFile = req.files.invoiceFile[0].location;
    }
    const newData = await Invoice.create(data);

    if (JSON.parse(data?.invoiceDetails)?.length) {
      for (let detail of JSON.parse(data?.invoiceDetails)) {
        detail.invoiceId = newData?.invoiceId;
        detail.companyId = req?.user?.companyId;
        detail.createdBy = detail.updatedBy = req?.user?.userId;

        let newInvoiceDetailData = await InvoiceDetail.create(detail);
      }
    }

    return res.status(200).json({
      status: 200,
      data: newData,
    });
  } catch (error) {
    console.error("Error creating invoice:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateInvoice = async (req, res) => {
  const invoiceId = req?.params?.id;
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.updatedBy = req?.user?.userId;

    if (req?.files?.invoiceFile?.length) {
      data.invoiceFile = req.files.invoiceFile[0].location;
    }

    const updatedData = await Invoice.update(data, {
      where: {
        invoiceId: invoiceId,
      },
    });

    if (JSON.parse(data?.invoiceDetails)?.length) {
      for (let detail of JSON.parse(data?.invoiceDetails)) {
        if (detail?.invoiceDetailId) {
          detail.updatedBy = req?.user?.userId;
          let updateInvoiceDetailData = await InvoiceDetail.update(detail, {
            where: {
              invoiceDetailId: detail?.invoiceDetailId,
              invoiceId: invoiceId,
            },
          });
        } else {
          detail.invoiceId = invoiceId;
          data.companyId = req?.user?.companyId;
          detail.createdBy = detail.updatedBy = req?.user?.userId;

          let newInvoiceDetailData = await InvoiceDetail.create(detail);
        }
      }
    }

    return res.status(200).json({
      status: 200,
      data: updatedData,
    });
  } catch (error) {
    console.error("Error update invoice:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteInvoice = async (req, res) => {
  const invoiceId = req.params.id;
  try {
    const invoice = await Invoice.findByPk(invoiceId);
    if (!invoice) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await Invoice.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          invoiceId: invoiceId,
        },
      }
    ).then(() => {
      return Invoice.findByPk(invoiceId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete invoice:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteInvoiceDetail = async (req, res) => {
  const invoiceDetailId = req.params.id;
  try {
    const invoiceDetail = await InvoiceDetail.findByPk(invoiceDetailId);
    if (!invoiceDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedData = await InvoiceDetail.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          invoiceDetailId: invoiceDetailId,
        },
      }
    ).then(() => {
      return InvoiceDetail.findByPk(invoiceDetailId);
    });
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error delete invoice detail:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateInvoiceStatus = async (req, res) => {
  try {
    const status = req.params.status;
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Invoice Status is required/invalid" });
    }

    let invoiceIds = req.body.invoiceIds;
    const updatedData = await Invoice.update(
      { isActive: status, updatedBy: req?.user?.userId },
      {
        where: {
          invoiceId: invoiceIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update invoice status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
