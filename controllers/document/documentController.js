const { Op, Sequelize } = require("sequelize");
const { checkFileType } = require("../../common/checkFileType");
const { paginate } = require("../../common/pagination");
const { sendMail, replacePlaceholders } = require("../../common/sendMail");
const { Document, User, DocumentUsers, DocumentComments, EmailNotification, SampleTemplate } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");
const { getIpAddress } = require("../../common/getIpV4Address");
const { addNotification } = require("../notification/notificationController");

module.exports.getDocuments = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "documentId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    const shareType = req.query.shareType;
    let search = req?.query?.search;

    const userId = req.user.userId;
    const isAdmin = req.user.isAdmin;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (shareType) {
      query["shareType"] = shareType;
    }

    if (search) {
      query[Op.or] = [
        { documentId: { [Op.like]: "%" + search + "%" } },
        { documentName: { [Op.like]: "%" + search + "%" } },
        { documentFileName: { [Op.like]: "%" + search + "%" } },
      ];
    }

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["createdAt"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    const documentInclude = [
      {
        model: DocumentUsers,
        as: "sharedWith",
        attributes: ["userId", "view", "edit", "owner"],
        include: [
          {
            model: User,
            as: "userDetail",
            attributes: ["firstName", "lastName"],
          },
        ],
        required: true,
      },
      {
        model: User,
        as: "userDetail",
        attributes: ["firstName", "lastName"],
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
    ];

    if (!isAdmin) {
      query["documentId"] = {
        [Op.in]: Sequelize.literal(`
          (SELECT documentId FROM DocumentUsers WHERE userId = ${userId})
        `),
      };
    }

    const documents = await Document.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: documentInclude,
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...documents?.rows],
      count: documents?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getDocumentWithComments = async (req, res) => {
  const documentId = req?.params?.id;
  try {
    let query = {
      status: true,
      documentId: documentId,
    };

    const document = await Document.findOne({
      where: query,
      include: [
        {
          model: DocumentComments,
          as: "replies",
          attributes: {
            include: [
              [
                Sequelize.literal(`(
                  SELECT COUNT(*)
                  FROM DocumentComments AS reply
                  WHERE reply.parentId = replies.documentCommentId
                )`),
                "replyCount",
              ],
            ],
          },
          include: [
            {
              model: User,
              as: "userDetail",
              attributes: ["firstName", "lastName"],
            },
          ],
          where: { parentId: -1 },
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: document,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getReplyComments = async (req, res) => {
  const documentId = req?.params?.id;
  const documentCommentId = req?.params?.documentCommentId;
  try {
    let query = {
      status: true,
      documentId: documentId,
      parentId: documentCommentId,
    };

    const documentComments = await DocumentComments.findAll({
      where: query,
      attributes: {
        include: [
          [
            Sequelize.literal(`(
              SELECT COUNT(*)
              FROM DocumentComments AS subReplies
              WHERE subReplies.parentId = DocumentComments.documentCommentId
            )`),
            "replyCount",
          ],
        ],
      },
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: documentComments,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.saveCreateDocument = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.userId = req?.user?.userId;
    data.shareType = "create";
    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.documentFile?.length) {
      const file_extension = req.files.documentFile[0].originalname.slice(((req.files.documentFile[0].originalname.lastIndexOf(".") - 1) >>> 0) + 2);
      data.documentFile = req.files.documentFile[0].location;
      data.documentFileType = checkFileType(file_extension);
      data.documentFileName = req.files.documentFile[0].originalname;
    }
    const newDocument = await Document.create(data);

    return res.status(200).json({ status: 200, data: newDocument });
  } catch (error) {
    console.error("Error save create document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateCreateDocument = async (req, res) => {
  const documentId = req?.params?.id;
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.updatedBy = req?.user?.userId;

    const updateDocument = await Document.update(data, {
      where: { documentId: documentId },
    });

    if (data?.users?.length) {
      await this.addDocumentUser(documentId, data?.users, req?.user?.userId, req);
    }
    return res.status(200).json({ status: 200, data: updateDocument });
  } catch (error) {
    console.error("Error update creating document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createDocument = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "Enter required inputs" });
    }

    data.companyId = req?.user?.companyId;
    data.userId = req?.user?.userId;
    data.shareType = "upload";
    data.createdBy = data.updatedBy = req?.user?.userId;
    if (req?.files?.documentFile?.length) {
      const file_extension = req.files.documentFile[0].originalname.slice(((req.files.documentFile[0].originalname.lastIndexOf(".") - 1) >>> 0) + 2);
      data.documentFile = req.files.documentFile[0].location;
      data.documentFileType = checkFileType(file_extension);
      data.documentFileName = req.files.documentFile[0].originalname;
    }
    const newDocument = await Document.create(data);
    if (JSON.parse(data?.users)?.length) {
      await this.addDocumentUser(newDocument?.documentId, JSON.parse(data?.users), req?.user?.userId, req);
    }
    return res.status(200).json({ status: 200, data: newDocument });
  } catch (error) {
    console.error("Error creating document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.addDocumentUser = async (documentId, users, authUserId, req) => {
  try {
    const documentDetail = await Document.findByPk(documentId);
    if (!documentDetail) {
      return { status: 404, error: "Not found!" };
    }

    // for sending mail to get all users
    let userIds = [];

    if (users?.length) {
      for (const [index, user] of users.entries()) {
        let createData = {};
        createData.userId = user.userId;
        createData.documentId = documentId;
        createData.view = user.view;
        createData.edit = user.edit;
        createData.owner = user.owner;
        createData.createdBy = createData.updatedBy = authUserId;
        let newDocumentUser = await DocumentUsers.create(createData);

        // await this.sendDocumentMail(
        //   documentDetail?.url,
        //   documentDetail?.userDetail?.email,
        //   data?.subject
        // );
        userIds.push(user.userId);
      }
      let createData = {};
      createData.userId = authUserId;
      createData.documentId = documentId;
      createData.view = true;
      createData.edit = true;
      createData.owner = true;
      createData.createdBy = createData.updatedBy = authUserId;
      let newDocumentUser = await DocumentUsers.create(createData);

      if (!req?.user?.isAdmin) {
        const adminUser = await User.findOne({
          where: { isAdmin: true, companyId: req?.user?.companyId },
          attributes: ["userId"],
        });
        let adminCreateData = {};
        adminCreateData.userId = adminUser?.userId;
        adminCreateData.documentId = documentId;
        adminCreateData.view = true;
        adminCreateData.edit = true;
        adminCreateData.owner = true;
        adminCreateData.createdBy = adminCreateData.updatedBy = authUserId;
        await DocumentUsers.create(adminCreateData);

        userIds.push(adminUser?.userId);
      }

      // Send emails after all users are added
      await sendDocumentMail(userIds, documentDetail, req);
    }
    return;
  } catch (error) {
    console.error("Error Add document user:", error);
  }
};

const sendDocumentMail = async (userIds, documentDetail, req) => {
  try {
    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      document_name: documentDetail?.documentName,
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Document_email",
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Document_email",
          isEmailMasterTemplate: false,
          status: true,
          isActive: true,
        },
      });

      let data = JSON.parse(JSON.stringify(sampleData));
      delete data.id;

      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = req?.user?.companyId;

      const ipv4Address = getIpAddress(req);
      data.ipAddress = ipv4Address;

      const newTemplate = await EmailNotification.create(data);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);

      const userDetails = await User.findAll({
        where: { userId: userIds },
        attributes: ["email"],
      });

      const emails = userDetails.map((user) => user.email);

      for (const email of emails) {
        await sendMail(req?.user?.companyId, email, sampleData.subject, body);
      }
    }

    // for notificaiton
    const companyAdmin = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });

    if (userIds?.length) {
      const isAdminInGroup = userIds.some((member) => member === companyAdmin?.userId);
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId;
        notificationObj.link = documentDetail?.shareType == "create" ? `/createDocument` : "/uploadDocument";
        notificationObj.description = `New document ${documentDetail?.documentName} shared by ${req?.user?.firstName || req?.user?.lastName}`;
        notificationObj.heading = "Document Shared 📄";
        notificationObj.priorityId = 1;
        notificationObj.type = "document";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        addNotification(notificationObj, req);
      }
      // Only send admin notification if admin is not already in group members
      if (req?.user?.userId !== companyAdmin?.userId && !isAdminInGroup) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = companyAdmin?.userId;
        notificationObj.link = documentDetail?.shareType == "create" ? `/createDocument` : "/uploadDocument";
        notificationObj.description = `New document ${documentDetail?.documentName} shared by ${req?.user?.firstName || req?.user?.lastName}`;
        notificationObj.heading = "Document Shared 📄";
        notificationObj.priorityId = 1;
        notificationObj.type = "document";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        addNotification(notificationObj, req);
      }
    }
  } catch (error) {
    console.error("Error Add document user:", error);
  }
};

module.exports.addComment = async (req, res) => {
  const data = req.body;
  try {
    if (!data && !data?.userId && !data?.documentId) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.userId = req?.user?.userId;

    data.createdBy = data.updatedBy = req?.user?.userId;
    const newDocument = await DocumentComments.create(data);

    return res.status(200).json({ status: 200, data: newDocument });
  } catch (error) {
    console.error("Error add document comment:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateDocumentComments = async (req, res) => {
  const documentCommentId = req?.params?.documentCommentId;
  const data = req.body;
  try {
    if (!data) {
      return res.status(400).send({ error: "Enter required input" });
    }

    const documentComment = await DocumentComments.findByPk(documentCommentId);
    if (!documentComment) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedComment = await DocumentComments.update(data, {
      where: {
        documentCommentId: documentCommentId,
      },
    }).then(() => {
      return DocumentComments.findByPk(documentCommentId);
    });
    return res.status(200).json({ status: 200, data: updatedComment });
  } catch (error) {
    console.error("Error update document comment:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
