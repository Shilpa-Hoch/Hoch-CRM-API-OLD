const { paginate } = require("../../common/pagination");
const { ScreenCaptureFileUpload, Company, EmailNotificationFooter } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");
const { replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");

module.exports.getScreenCaptureUploadedFiles = async (req, res) => {
  try {
    const page = req.body.page;
    const pageSize = req.body.pageSize;
    const sort = req?.body?.sortedColumn || "screenCaptureFileUploadId";
    const sortOrder = req?.body?.sortOrder || "DESC";
    const os = req?.body?.os;
    let order = [sort, sortOrder];

    let query = {};
    if (os) {
      query["os"] = os;
    }
    const scUploadedFiles = await ScreenCaptureFileUpload.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [order],
    });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...scUploadedFiles?.rows],
      count: scUploadedFiles?.count,
    });
  } catch (error) {
    console.error("Error get scUploadedFiles:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllActiveSCFiles = async (req, res) => {
  try {
    const scUploadedFiles = await ScreenCaptureFileUpload.findAll({
      where: { activeStatus: true, status: true },
    });

    return res.status(200).json({
      status: 200,
      data: scUploadedFiles,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createScFileUpload = async (req, res) => {
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    data.createdBy = data.updatedBy = req.user.userId;

    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.scFile?.length) {
      data.scFile = req.files.scFile[0].location;
    }
    // Fetch the latest version for this entity
    const latestEntry = await ScreenCaptureFileUpload.findOne({
      where: {},
      order: [["screenCaptureFileUploadId", "DESC"]],
    });

    // Determine the new version number
    let newVersion = "v1";
    if (latestEntry && latestEntry.version) {
      const versionNumber = parseInt(latestEntry.version.replace("v", ""), 10);
      newVersion = `v${versionNumber + 1}`;
    }

    // Assign the new version to the data object
    data.version = newVersion;
    // Create new record
    const newEntry = await ScreenCaptureFileUpload.create(data);

    return res.status(200).send({ status: 200, data: newEntry });
  } catch (error) {
    console.error("Error creating screenCaptureFileUpload:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateScUploadFileAndSendMail = async (req, res) => {
  try {
    const screenCaptureFileUploadId = req?.body?.screenCaptureFileUploadId;
    const data = req.body;
    if (!data || !screenCaptureFileUploadId) {
      return res.status(400).send({ error: "screenCaptureFileUploadId is required" });
    }
    const companyDetail = await Company.findByPk(req?.user?.companyId);
    data.updatedBy = req?.user?.userId;
    const updatedData = await ScreenCaptureFileUpload.update(data, {
      where: {
        screenCaptureFileUploadId: screenCaptureFileUploadId,
      },
    }).then(() => {
      return ScreenCaptureFileUpload.findByPk(screenCaptureFileUploadId);
    });
    let companies;

    if (updatedData?.os === "Linux") {
      companies = await Company.findAll({
        where: { isAllowLinuxSCExe: true, status: true },
        attributes: ["companyId", "name", "adminEmail"],
      });
    }
    if (updatedData?.os === "Windows") {
      companies = await Company.findAll({
        where: { isAllowWindowsSCExe: true, status: true },
        attributes: ["companyId", "name", "adminEmail"],
      });
    }
    if (updatedData?.os === "iOS") {
      companies = await Company.findAll({
        where: { isAllowIOSSCExe: true, status: true },
        attributes: ["companyId", "name", "adminEmail"],
      });
    }

    await this.sendSCFileMail(req, updatedData, data, companyDetail, companies);

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update screenCaptureFileUpload:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.sendSCFileMail = async (req, updatedData, data, companyDetail, companies) => {
  const replacements = {
    link: updatedData?.scFile,
    version: updatedData?.version,
    os: updatedData?.os,
    company_logo: companyDetail?.logoImage,
    company_name: companyDetail?.name,
    company_email: companyDetail?.adminEmail,
    company_mobileNo: companyDetail?.mobileNo,
  };
  let EmailNotificaitonFooter = await EmailNotificationFooter.findOne({
    where: {
      isCrmManage: true,
      status: true,
    },
  });
  const body = replacePlaceholders(data.body, replacements);
  for (const company of companies) {
    await sendMailFromSuperAdminOrCRMManageUser(
      req?.user?.companyId,
      company?.adminEmail,
      data.subject,
      body,
      "",
      "",
      (isCrmManage = 1),
      EmailNotificaitonFooter?.dataValues?.footerBody
    );
  }
};

module.exports.updateScreenCaptureFileUploadStatus = async (req, res) => {
  try {
    const activeStatus = req.body.activeStatus;
    if (!activeStatus || !["true", "false"].includes(activeStatus)) {
      return res.status(400).send({ error: "ScreenCaptureFileUpload Status is required/invalid" });
    }

    let screenCaptureFileUploadIds = req.body.screenCaptureFileUploadIds;
    const updatedData = await ScreenCaptureFileUpload.update(
      { activeStatus: activeStatus, updatedBy: req?.user?.userId },
      {
        where: {
          screenCaptureFileUploadId: screenCaptureFileUploadIds,
        },
      }
    );

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error update screenCaptureFileUpload status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
