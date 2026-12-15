const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { sendMail, replacePlaceholders, sendMailFromSuperAdminOrCRMManageUser } = require("../../common/sendMail");
const { PolicyDocument, User, Company } = require("../../config/database");
const jwt = require("jsonwebtoken");
const { addNotification } = require("../notification/notificationController");
const { Op } = require("sequelize");
const { checkFileType } = require("../../common/checkFileType");

module.exports.getPolicyDocumentFromUserId = async (req, res) => {
  try {
    const sort = "policyDocumentId";
    const sortOrder = "DESC";
    const userId = req?.body?.userId;

    let order = [sort, sortOrder];

    let query = {
      status: true,
      userId: userId,
    };

    let policyDocuments = await PolicyDocument.findAll({
      where: query,
      attributes: ["policyName", "signedDocument", "userId"],
      order: [order],
    });
    policyDocuments = policyDocuments?.filter((val) => val?.signedDocument);
    return res.status(200).json({
      status: 200,
      data: policyDocuments,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getPolicyDocuments = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "policyDocumentId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const authUser = req?.user;

    let order = [sort, sortOrder];

    let query = {
      status: true,
      [Op.or]: [{ userId: authUser?.userId }, { createdBy: req?.user?.userId }],
    };

    if (!authUser?.isSuperAdmin) {
      query[Op.or] = [{ companyId: authUser.companyId }, { email: authUser?.email }];
    }

    // search by company name, policy id, shared type, shared with, email id and subject
    let search = req?.query?.search;

    if (search) {
      query[Op.or] = [
        { policyDocumentId: { [Op.like]: "%" + search + "%" } },
        { shareType: { [Op.like]: "%" + search + "%" } },
        { email: { [Op.like]: "%" + search + "%" } },
        { subject: { [Op.like]: "%" + search + "%" } },
        { "$company.name$": { [Op.like]: `%${search}%` } },
        { "$userDetail.firstName$": { [Op.like]: `%${search}%` } },
        { "$userDetail.lastName$": { [Op.like]: `%${search}%` } },
      ];
    }
    const policyDocuments = await PolicyDocument.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Company,
          as: "company",
          attributes: ["name"],
        },
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName", "email"],
          // required: true,
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...policyDocuments?.rows],
      count: policyDocuments?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getPolicyDocumentFromToken = async (req, res) => {
  try {
    const token = req?.body?.token;
    if (!token) {
      return res.status(400).send({ error: "Token Not Found" });
    }

    await this.decodeToken(token, res);
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createPolicyDocument = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.document?.length) {
      data.document = req.files.document[0].location;
      const file_extension = req.files.document[0].originalname.slice(((req.files.document[0].originalname.lastIndexOf(".") - 1) >>> 0) + 2);
      data.documentFileType = checkFileType(file_extension);
    }
    const newDocument = await PolicyDocument.create(data);

    if (newDocument?.policyDocumentId) {
      let uploadedDocument = await PolicyDocument.findOne({
        where: { policyDocumentId: newDocument?.policyDocumentId },
      });

      const token = await this.generateUrlToken(newDocument?.policyDocumentId);
      uploadedDocument.url = token;
      uploadedDocument.view = true;

      await uploadedDocument.save();
      const documentUrl = process.env.PDF_SIGN_URL + token;

      return res.status(200).json({
        status: 200,
        data: uploadedDocument,
        documentUrl: documentUrl,
      });
    }
  } catch (error) {
    console.error("Error creating policy document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateAndSendPolicyDocument = async (req, res) => {
  const data = req.body;
  const policyDocumentId = req?.params?.id;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }
    let fromExternal = false;
    const companyDetail = await Company.findByPk(req?.user?.companyId);
    const policyDocumentDetail = await PolicyDocument.findByPk(policyDocumentId);
    if (!policyDocumentDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    if (policyDocumentDetail?.shareType === "external") {
      fromExternal = true;
      const updatedPolicyDocument = await PolicyDocument.update(data, {
        where: {
          policyDocumentId: policyDocumentId,
        },
      }).then(() => {
        return PolicyDocument.findByPk(policyDocumentId);
      });

      const token = await this.generateUrlToken(updatedPolicyDocument?.policyDocumentId);
      updatedPolicyDocument.url = token;

      await updatedPolicyDocument.save();

      await this.sendDocumentMail(req, updatedPolicyDocument?.url, updatedPolicyDocument?.email, data, companyDetail, fromExternal);

      return res.status(200).json({ status: 200, data: updatedPolicyDocument });
    } else {
      const companyAdmin = await User.findOne({
        where: { isAdmin: true, companyId: req?.user?.companyId },
        attributes: ["userId"],
      });
      if (data?.users?.length) {
        // Check if admin is already in users
        const isAdminInGroup = data?.users.some((member) => member.userId?.toString() === companyAdmin?.userId?.toString());
        for (const [index, user] of data?.users.entries()) {
          let createData = JSON.parse(JSON.stringify(data));
          if (index !== 0) {
            createData.userId = user.userId;
            createData.view = user.view;
            createData.download = user.download;
            createData.submit = user.submit;
            createData.createdBy = createData.updatedBy = req?.user?.userId;
            let newDocument = await PolicyDocument.create(createData);

            const token = await this.generateUrlToken(newDocument?.policyDocumentId);
            newDocument.url = token;
            await newDocument.save();

            const policyDocumentDetail = await PolicyDocument.findByPk(newDocument?.policyDocumentId, {
              include: [
                {
                  model: User,
                  as: "userDetail",
                  attributes: ["firstName", "lastName", "email"],
                },
              ],
            });

            await this.sendDocumentMail(req, policyDocumentDetail?.url, policyDocumentDetail?.userDetail?.email, data, companyDetail);

            const notificationObj = {};
            notificationObj.senderId = req?.user?.userId;
            notificationObj.receiverId = user.userId;
            notificationObj.link = `/policyDocument`;
            notificationObj.description = `New policy document shared by ${req?.user?.firstName + " " + req?.user?.lastName} `;
            notificationObj.heading = "Policy Document Shared 📄";
            notificationObj.priorityId = 1;
            notificationObj.type = "policyDocument";
            notificationObj.date = new Date();
            notificationObj.companyId = req?.user?.companyId;
            addNotification(notificationObj, req);
          }
        }

        let updateData = JSON.parse(JSON.stringify(data));
        updateData.userId = data.users[0].userId;
        updateData.view = data.users[0].view;
        updateData.download = data.users[0].download;
        updateData.submit = data.users[0].submit;
        const updatedPolicyDocument = await PolicyDocument.update(updateData, {
          where: {
            policyDocumentId: policyDocumentId,
          },
        }).then(() => {
          return PolicyDocument.findByPk(policyDocumentId, {
            include: [
              {
                model: User,
                as: "userDetail",
                attributes: ["firstName", "lastName", "email"],
              },
            ],
          });
        });

        const token = await this.generateUrlToken(updatedPolicyDocument?.policyDocumentId);
        updatedPolicyDocument.url = token;
        await updatedPolicyDocument.save();

        await this.sendDocumentMail(req, updatedPolicyDocument?.url, updatedPolicyDocument?.userDetail?.email, data, companyDetail);

        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = data.users[0].userId;
        notificationObj.link = `/policyDocument`;
        notificationObj.description = `New policy document shared by ${req?.user?.firstName + " " + req?.user?.lastName} `;
        notificationObj.heading = "Policy Document Shared 📄";
        notificationObj.priorityId = 1;
        notificationObj.type = "policyDocument";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);

        // Only send admin notification if admin is not already in USERS
        if (req?.user?.userId !== companyAdmin?.userId && !isAdminInGroup) {
          const adminNotificationObj = {};
          adminNotificationObj.senderId = req?.user?.userId;
          (adminNotificationObj.receiverId = companyAdmin?.userId), (adminNotificationObj.link = `/policyDocument`);
          adminNotificationObj.description = `New policy document shared by ${req?.user?.firstName + " " + req?.user?.lastName} `;
          adminNotificationObj.heading = "Policy Document Shared 📄";
          adminNotificationObj.priorityId = 1;
          adminNotificationObj.type = "policyDocument";
          adminNotificationObj.date = new Date();
          adminNotificationObj.companyId = req?.user?.companyId;
          addNotification(adminNotificationObj, req);
        }

        return res.status(200).json({ status: 200, data: updatedPolicyDocument });
      }
    }
  } catch (error) {
    console.error("Error update and send policy document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.sendDocumentMail = async (req, url, email, data, companyDetail, fromExternal) => {
  const expiryHour = String(data?.expiryTime).padStart(2, "0");
  const expiryMinutes = String(data?.expiryTimeInMinutes).padStart(2, "0");

  const replacements = {
    link: process.env.PDF_SIGN_URL + url,
    expiry_time: `${expiryHour}:${expiryMinutes}`,
    policy_document_name: data?.policyName,
    company_logo: companyDetail?.logoImage,
    company_name: companyDetail?.name,
    company_email: companyDetail?.email,
    company_mobileNo: companyDetail?.mobileNo,
  };

  const body = replacePlaceholders(data.body, replacements);
  if (fromExternal) {
    await sendMailFromSuperAdminOrCRMManageUser(req?.user?.companyId, email, data.subject, body);
  } else {
    await sendMail(req?.user?.companyId, email, data.subject, body);
  }
};

module.exports.generateUrlToken = async (policyDocumentId) => {
  let uploadedDocument = await PolicyDocument.findOne({
    where: { policyDocumentId: policyDocumentId },
  });

  const expirationHours = parseInt(uploadedDocument?.expiryTime || 0);
  const expirationMinutes = parseInt(uploadedDocument?.expiryTimeInMinutes || 0);

  const currentTime = new Date();
  const expirationTime = new Date(currentTime);

  // Add hours and minutes to the current time
  expirationTime.setHours(currentTime.getHours() + expirationHours);
  expirationTime.setMinutes(currentTime.getMinutes() + expirationMinutes);

  const expiresIn = Math.floor((expirationTime.getTime() - currentTime.getTime()) / 1000);

  const token = jwt.sign({ policyDocumentId }, process.env.TOKEN_KEY, {
    expiresIn,
  });

  return token;
};

module.exports.decodeToken = async (token, res) => {
  try {
    // Decode the token synchronously
    const decoded = jwt.verify(token, process.env.TOKEN_KEY);

    if (!decoded) {
      return res.status(401).send({ error: "Invalid Token" });
    }

    const policyDocumentId = decoded.policyDocumentId;

    // Fetch the document detail
    const documentDetail = await PolicyDocument.findOne({
      where: {
        policyDocumentId: policyDocumentId,
        status: true,
      },
    });

    if (!documentDetail) {
      return res.status(404).send({ error: "Document not found or inactive" });
    }

    return res.status(200).json({ status: 200, data: documentDetail });
  } catch (err) {
    // console.error("err: ", err);
    if (err?.message === "jwt expired") {
      return res.status(200).send({ message: "jwt expired" });
    } else {
      return res.status(500).send({ error: "Invalid Token" });
    }
  }
};

module.exports.uploadSignedPolicyDocument = async (req, res) => {
  const data = req.body;
  try {
    if (!data && !data?.token) {
      return res.status(400).send({ error: "Token is required" });
    }
    if (req?.files?.signedDocument?.length) {
      data.signedDocument = req.files.signedDocument[0].location;
    }

    const policyDocumentId = req?.body?.policyDocumentId;

    const policyDocumentDetail = await PolicyDocument.findOne({
      where: {
        policyDocumentId: policyDocumentId,
        status: true,
      },
    });

    if (!policyDocumentDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedData = await PolicyDocument.update(data, {
      where: {
        policyDocumentId: policyDocumentId,
      },
    }).then(() => {
      return PolicyDocument.findByPk(policyDocumentId);
    });

    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error upload signed document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
