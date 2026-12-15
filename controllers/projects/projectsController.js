const { Op, Sequelize } = require("sequelize");
const { checkFileType } = require("../../common/checkFileType");
const { paginate } = require("../../common/pagination");
const { Project, ProjectDetail, ProjectDocuments, User, CategoryMaster, TaskDetail, PriorityMaster, EmailNotification, SampleTemplate, Task } = require("../../config/database");
const { addNotification } = require("../notification/notificationController");
const { addErrorHandling } = require("../../common/errorHandling");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");
const { getIpAddress } = require("../../common/getIpV4Address");

module.exports.getProjects = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const search = req?.query?.search;
    const priorityId = req?.query?.priorityId;

    const queryObj = req?.query;
    const authUser = req?.user;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    // Add search functionality
    if (search) {
      query["name"] = {
        [Op.like]: "%" + search + "%",
      };
    }

    // Filter by priority ID if provided
    if (priorityId) {
      query["priorityId"] = priorityId;
    }

    // Include tasks based on whether the user is admin or not
    let taskInclude = {};
    if (!authUser?.isAdmin) {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        include: [
          {
            model: User,
            as: "userName",
            attributes: ["firstName", "lastName", "profileImage"], // Include all users assigned to tasks
          },
        ],
        where: { companyId: req?.user?.companyId },
        required: false,
      };

      // Add condition to check if userId in Project matches the logged-in user
      query[Op.or] = [
        { userId: authUser?.userId }, // Logged-in user is the owner of the project
        Sequelize.literal(`EXISTS (SELECT 1 FROM TaskDetails WHERE TaskDetails.projectId = Project.projectId AND TaskDetails.userId = ${authUser?.userId})`),
      ];
    } else {
      taskInclude = {
        model: TaskDetail,
        as: "taskDetails",
        attributes: ["userId"],
        include: [
          {
            model: User,
            as: "userName",
            attributes: ["firstName", "lastName", "profileImage"],
          },
        ],
        where: { companyId: req?.user?.companyId },
        required: false,
      };
    }

    // Additional filters based on status
    if (queryObj?.status && queryObj?.status !== "all") {
      query["projectStatus"] = queryObj?.status;
    }

    // Fetch projects with pagination, conditions, and task count
    const projects = await Project.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: PriorityMaster,
          as: "priorityDetail",
          attributes: ["name"],
        },
        {
          model: User,
          as: "projectManagerDetail",
          attributes: ["firstName", "lastName"],
          required: false,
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
        {
          model: ProjectDocuments,
          as: "projectDocuments",
          attributes: ["filePath", "fileName"],
          where: { status: true },
          required: false,
        },
        {
          model: ProjectDetail,
          as: "projectDetails",
          attributes: ["categoryId"],
          include: [
            {
              model: CategoryMaster,
              as: "categoryDetail",
              attributes: ["name"],
            },
          ],
        },
        {
          ...taskInclude, // Apply the taskDetails include logic
        },
        {
          model: Task,
          as: "tasks", // Ensure this alias matches the actual association alias
          attributes: ["taskStatus"],
          required: false, // In case a project has no tasks
        },
      ],
      order: [["projectId", "DESC"]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...projects?.rows],
      count: projects?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllProjects = async (req, res) => {
  try {
    const projects = await Project.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },

      order: [["projectId", "DESC"]],
    });

    return res.status(200).json({
      status: 200,
      data: projects,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getProject = async (req, res) => {
  try {
    const projectId = req.params.id;
    const project = await Project.findOne({
      where: {
        projectId: projectId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: ProjectDetail,
          as: "projectDetails",
          attributes: ["categoryId"],
          include: [
            {
              model: CategoryMaster,
              as: "categoryDetail",
              attributes: ["categoryId", "name"],
            },
          ],
        },
        {
          model: ProjectDocuments,
          as: "projectDocuments",
          attributes: ["id", "filePath", "fileName"],
          where: { status: true },
          required: false,
        },
        {
          model: PriorityMaster,
          as: "priorityDetail",
          attributes: ["name"],
        },
        {
          model: User,
          as: "projectManagerDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
    });

    if (project === null) {
      return res.status(404).send({
        status: 404,
        error: "Project not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: project,
      });
    }
  } catch (error) {
    console.error("Error get project:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllProjectsFromUser = async (req, res) => {
  const userId = req?.params?.userId;
  try {
    const taskUsers = await TaskDetail.findAll({
      where: { userId: userId },
      attributes: ["userId", "projectId"],
    });
    const projectIds = Array.from(new Set(taskUsers?.map((mod) => mod?.projectId)));

    const projects = await Project.findAll({
      where: { projectId: projectIds, projectStatus: { [Op.ne]: "completed" } },
    });

    return res.status(200).json({
      status: 200,
      data: projects,
    });
  } catch (error) {
    console.error("Error get all project by user :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createProject = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data?.name)) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    data.prefix = "H_" + data.name.replace(" ", "").slice(0, 4).toUpperCase();

    const project = await Project.findOne({
      where: {
        userId: data.userId,
        name: data.name,
        companyId: req?.user?.companyId,
        status: true,
      },
    });

    if (project) {
      return res.status(409).json({ error: "Project already exist" });
    }

    const newProject = await Project.create(data);
    const catIDS = data?.categoryId?.split(",");
    if (catIDS.length) {
      for (const category of catIDS) {
        let catObj = {};
        catObj.projectId = newProject.projectId;
        catObj.categoryId = category;
        catObj.createdBy = catObj.updatedBy = req?.user?.userId;
        catObj.companyId = req?.user?.companyId;
        const newProjectCategory = await ProjectDetail.create(catObj);
      }
    }
    if (req.files.length) {
      for (const file of req.files) {
        let documentObj = {};
        const file_extension = file.originalname.slice(((file.originalname.lastIndexOf(".") - 1) >>> 0) + 2);
        documentObj.projectId = newProject.projectId;
        documentObj.fileType = checkFileType(file_extension);
        documentObj.filePath = file.location;
        documentObj.fileName = file.originalname;
        documentObj.createdBy = documentObj.updatedBy = req?.user?.userId;
        documentObj.companyId = req?.user?.companyId;
        const newProjectDocument = await ProjectDocuments.create(documentObj);
      }
    }

    // for send Mail to user

    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      project_name: newProject?.name,
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Project_Create_email",
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Project_Create_email",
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

    let findProjectManager = await User.findOne({
      where: { companyId: req?.user?.companyId, userId: data.userId },
      attributes: ["userId", "email"],
    });

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMail(req?.user?.companyId, findProjectManager?.email, sampleData.subject, body);
    }

    const adminUser = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });

    let receiverId = [adminUser?.userId, data?.userId];

    if (receiverId?.length) {
      for (const userId of receiverId) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId;
        notificationObj.link = `/projects`;
        notificationObj.description = `A new project, ${newProject?.name}, has been successfully created`;
        notificationObj.heading = "New Project Created! 🚀";
        notificationObj.priorityId = 1;
        notificationObj.type = "project";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }

    return res.status(200).json({ status: 200, data: newProject });
  } catch (error) {
    console.error("Error creating Project:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateProject = async (req, res) => {
  try {
    let data = req.body;
    const projectId = req.params.id;

    if (!(data && data?.name)) {
      return res.status(400).send({ error: "Enter required data" });
    }
    let project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).send({
        status: 404,
        error: "Project not found",
      });
    }
    const checkAlreadyExists = await Project.findOne({
      where: {
        projectId: { [Op.ne]: projectId },
        userId: data.userId,
        name: data.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Project already exists" });
    }

    data.prefix = project?.prefix;
    data.updatedBy = req?.user?.userId;

    const updated = await Project.update(data, {
      where: { projectId: projectId },
    }).then(() => {
      return Project.findByPk(projectId);
    });

    const catIDS = data?.categoryId?.split(",");
    if (catIDS.length) {
      const projectDetails = await ProjectDetail.findAll({
        where: { projectId: projectId },
      });
      const itemsData = projectDetails.map((item) => item.dataValues);

      const existingCatIds = itemsData.map((item) => item.categoryId?.toString());

      const itemsToDelete = existingCatIds.filter((oldItem) => !catIDS.includes(oldItem));
      const itemsToCreate = catIDS.filter((newItem) => !existingCatIds.includes(newItem));

      if (itemsToDelete.length > 0) {
        const detailIds = itemsData?.filter((item) => itemsToDelete.includes(item?.categoryId?.toString()))?.map((item) => item?.projectDetailId);
        if (detailIds?.length) {
          await ProjectDetail.destroy({
            where: { projectDetailId: detailIds },
          });
        }
      }

      if (itemsToCreate?.length) {
        for (const category of itemsToCreate) {
          let catObj = {};
          catObj.projectId = projectId;
          catObj.categoryId = category;
          catObj.createdBy = catObj.updatedBy = req?.user?.userId;
          catObj.companyId = req?.user?.companyId;
          const newProjectCategory = await ProjectDetail.create(catObj);
        }
      }
    }

    if (req?.files?.length) {
      for (const file of req.files) {
        let documentObj = {};
        const file_extension = file.originalname.slice(((file.originalname.lastIndexOf(".") - 1) >>> 0) + 2);

        documentObj.projectId = projectId;
        documentObj.fileType = checkFileType(file_extension);
        documentObj.filePath = file.location;
        documentObj.fileName = file.originalname;
        documentObj.createdBy = documentObj.updatedBy = req?.user?.userId;
        documentObj.companyId = req?.user?.companyId;

        const newProjectDocument = await ProjectDocuments.create(documentObj);
      }
    }

    // for send Mail to user

    const replacements = {
      company_logo: req?.user?.companyDetail?.logoImage,
      company_name: req?.user?.companyDetail?.name,
      project_name: updated?.name,
    };

    let sampleData = await EmailNotification.findOne({
      where: {
        emailNotificationId: "Project_Update_email",
        status: true,
        isActive: true,
        companyId: req?.user?.companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: "Project_Update_email",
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

    let findProjectManager = await User.findOne({
      where: { companyId: req?.user?.companyId, userId: updated?.userId },
      attributes: ["userId", "email"],
    });

    if (haveToSend) {
      const body = replacePlaceholders(sampleData.body, replacements);
      await sendMail(req?.user?.companyId, findProjectManager?.email, sampleData.subject, body);
    }

    const adminUser = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });

    let receiverId = [adminUser?.userId, Number(data?.userId)];

    if (receiverId?.length) {
      for (const userId of receiverId) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId;
        notificationObj.link = `/projects`;
        notificationObj.description = `The project ${project?.name} has been successfully updated`;
        notificationObj.heading = "Project Updated! 🔄";
        notificationObj.priorityId = 1;
        notificationObj.type = "project";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }
    }

    const taskUsers = await TaskDetail.findAll({
      where: { projectId: projectId, finalStatus: { [Op.ne]: "completed" } },
      attributes: ["userId"],
    });

    const userIds = Array.from(new Set(taskUsers?.map((mod) => mod?.userId)));

    if (userIds?.length) {
      for (const userId of userIds) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId;
        notificationObj.link = `/projects`;
        notificationObj.description = `The project ${project?.name} has been successfully updated`;
        notificationObj.heading = "Project Updated! 🔄";
        notificationObj.priorityId = 1;
        notificationObj.type = "project";
        notificationObj.date = new Date();
        notificationObj.companyId = 1;
        addNotification(notificationObj, req);
      }
    }

    return res.status(200).json({ status: 200, data: updated });
  } catch (error) {
    console.error("Error in update Project:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteProjectDocument = async (req, res) => {
  try {
    const id = req.params.id;
    const projectId = req.params.projectId;

    let projectDocument = await ProjectDocuments.findByPk(id);
    if (!projectDocument) {
      return res.status(404).send({
        status: 404,
        error: "Project Document not found",
      });
    }
    const data = {
      updatedBy: req?.user?.userId,
      status: false,
    };

    const updated = await ProjectDocuments.update(data, {
      where: { projectId: projectId, id: id },
    }).then(() => {
      return ProjectDocuments.findByPk(id);
    });

    return res.status(200).json({ status: 200, data: updated });
  } catch (error) {
    console.error("Error in delete Project document:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
