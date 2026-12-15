const { checkFileType } = require("../../common/checkFileType");
const { TaskDetail, Project, Task, TaskDocuments, User, sequelize, EmailTemplate, SampleTemplate, TaskDetailDocuments } = require("../../config/database");
const { Sequelize } = require("sequelize");
const { addNotification } = require("../notification/notificationController");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getTasks = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;

    const priorityId = req?.query?.priorityId;
    const projectId = req?.query?.projectId;
    const taskStatus = req?.query?.taskStatus;

    const offset = (page - 1) * pageSize;

    const authUser = req?.user;
    let userId;
    const companyId = req?.user?.companyId;

    let countQuery = `
      SELECT COUNT(DISTINCT Tasks.taskId) AS total
      FROM Tasks
      INNER JOIN Projects ON Tasks.projectId = Projects.projectId
      INNER JOIN PriorityMasters ON Tasks.priorityId = PriorityMasters.priorityId
      INNER JOIN CategoryMasters ON Tasks.categoryId = CategoryMasters.categoryId
      INNER JOIN TaskDetails ON Tasks.taskId = TaskDetails.taskId
      INNER JOIN Users ON TaskDetails.userId = Users.userId
    `;

    let query = `
      SELECT DISTINCT Tasks.taskId, Tasks.name, Tasks.startDate, Tasks.endDate, Tasks.taskStatus, Tasks.priorityId, 
        Tasks.projectId, Tasks.createdBy, Tasks.description,
        Projects.projectId, Projects.name AS projectName,
        CategoryMasters.categoryId, CategoryMasters.name AS categoryName,
        PriorityMasters.priorityId, PriorityMasters.name AS priorityName
      FROM Tasks
      INNER JOIN Projects ON Tasks.projectId = Projects.projectId
      INNER JOIN PriorityMasters ON Tasks.priorityId = PriorityMasters.priorityId
      INNER JOIN CategoryMasters ON Tasks.categoryId = CategoryMasters.categoryId
      INNER JOIN TaskDetails ON Tasks.taskId = TaskDetails.taskId
      INNER JOIN Users ON TaskDetails.userId = Users.userId
    `;

    if (!authUser?.isAdmin) {
      userId = authUser.userId;
      countQuery += ` WHERE (TaskDetails.userId = :userId OR Tasks.createdBy = :userId) AND Tasks.companyId = :companyId `;
      query += ` WHERE (TaskDetails.userId = :userId OR Tasks.createdBy = :userId) AND Tasks.companyId = :companyId `;
    } else {
      countQuery += ` WHERE Tasks.companyId = :companyId `;
      query += ` WHERE Tasks.companyId = :companyId `;
    }

    if (taskStatus) {
      const taskStatusCondition = `Tasks.taskStatus = :taskStatus`;
      countQuery += ` AND ${taskStatusCondition}`;
      query += ` AND ${taskStatusCondition}`;
    }

    if (priorityId) {
      const taskPriorityCondition = `Tasks.priorityId = :priorityId`;
      countQuery += ` AND ${taskPriorityCondition}`;
      query += ` AND ${taskPriorityCondition}`;
    }

    if (projectId) {
      const taskProjectCondition = `Tasks.projectId = :projectId`;
      countQuery += ` AND ${taskProjectCondition}`;
      query += ` AND ${taskProjectCondition}`;
    }

    query += `
      ORDER BY Tasks.taskId DESC
      LIMIT :pageSize OFFSET :offset
    `;

    let data = await Promise.all([
      sequelize.query(countQuery, {
        replacements: { userId, taskStatus, companyId, priorityId, projectId },
        type: Sequelize.QueryTypes.SELECT,
      }),
      sequelize.query(query, {
        replacements: {
          userId,
          taskStatus,
          pageSize,
          offset,
          companyId,
          priorityId,
          projectId,
        },
        type: Sequelize.QueryTypes.SELECT,
        raw: true,
      }),
    ])
      .then(async ([countResults, dataResults]) => {
        const totalCount = countResults[0].total;
        const totalPages = Math.ceil(totalCount / pageSize);

        // Initialize an array to hold tasks with assigned users
        const tasks = [];

        // Use for...of loop to iterate through tasks and fetch assigned users for each task
        for (const task of dataResults) {
          // Fetch assigned users for the current task
          const assignedUsersQuery = `
            SELECT Users.userId, Users.firstName, Users.lastName, Users.profileImage
            FROM TaskDetails
            INNER JOIN Users ON TaskDetails.userId = Users.userId
            WHERE TaskDetails.taskId = :taskId
          `;

          const assignedUsers = await sequelize.query(assignedUsersQuery, {
            replacements: { taskId: task.taskId },
            type: Sequelize.QueryTypes.SELECT,
          });

          // console.log("assigned Users : ", assignedUsers);

          // Remove duplicate users based on userId (if any)
          const uniqueAssignedUsers = Array.from(new Map(assignedUsers.map((user) => [user.userId, user])).values());

          // Add the task with assigned users to the tasks array
          tasks.push({
            ...task,
            assignedUsers: uniqueAssignedUsers,
          });
        }

        return {
          page: page,
          pageSize: pageSize,
          tasks: tasks,
          count: totalCount,
        };
      })
      .catch((error) => {
        console.error(error);
      });

    return res.status(200).json({
      status: 200,
      page: data?.page,
      pageSize: data?.pageSize,
      data: data?.tasks,
      count: data?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const task = await Task.findOne({
      where: { taskId: taskId, status: true, companyId: req?.user?.companyId },
      include: [
        {
          model: TaskDetail,
          as: "taskDetails",
          attributes: ["userId"],
        },
      ],
    });

    if (task === null) {
      return res.status(404).send({
        status: 404,
        error: "Task not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: task,
      });
    }
  } catch (error) {
    console.error("Error get task:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createTask = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.userId && data.projectId && data.name)) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;

    const newTask = await Task.create(data);

    if (data.userId) {
      let taskDetailObj = {};
      taskDetailObj.prefix = "H_" + data.name.replace(" ", "").slice(0, 4).toUpperCase();

      taskDetailObj.taskId = newTask.taskId;
      taskDetailObj.userId = data.userId;
      taskDetailObj.projectId = data.projectId;
      taskDetailObj.description = data.description;
      taskDetailObj.assignedBy = req?.user?.userId;
      taskDetailObj.createdBy = taskDetailObj.updatedBy = req?.user?.userId;
      taskDetailObj.companyId = req?.user?.companyId;

      const newTaskDetail = await TaskDetail.create(taskDetailObj);
      const notificationObj = {};
      notificationObj.senderId = req?.user?.userId;
      notificationObj.receiverId = data?.userId;
      notificationObj.link = `/tasks`;
      notificationObj.description = `Task assigned by ${req?.user?.firstName || ""} ${req?.user?.lastName ? req?.user?.lastName : ""}`;
      notificationObj.heading = newTask?.name;
      notificationObj.priorityId = newTask?.priorityId;
      notificationObj.type = "task";
      notificationObj.date = new Date();
      notificationObj.companyId = req?.user?.companyId;
      addNotification(notificationObj, req);
      const companyAdmin = await User.findOne({
        where: { isAdmin: true, companyId: req?.user?.companyId },
        attributes: ["userId"],
      });

      if (req?.user?.userId !== companyAdmin?.userId && data?.userId.toString() !== companyAdmin?.userId?.toString()) {
        const adminNotificationObj = {};
        adminNotificationObj.senderId = req?.user?.userId;
        adminNotificationObj.receiverId = companyAdmin?.userId;
        adminNotificationObj.link = `/tasks`;
        adminNotificationObj.description = `Task assigned by ${req?.user?.firstName || ""} ${req?.user?.lastName ? req?.user?.lastName : ""}`;
        adminNotificationObj.heading = newTask?.name;
        adminNotificationObj.priorityId = newTask?.priorityId;
        adminNotificationObj.type = "task";
        adminNotificationObj.date = new Date();
        adminNotificationObj.companyId = req?.user?.companyId;
        addNotification(adminNotificationObj, req);
      }
      /**  START SEND MAIL*/
      const companyId = req?.user?.companyId;
      await this.sendTaskMail(
        req,
        {
          company_logo: req?.user?.companyDetail?.logoImage,
          assigner_employee_name: `${req?.user?.firstName} ${req?.user?.lastName ? req?.user?.lastName : ""}`,
          userId: data?.userId,
          projectId: data.projectId,
          task_title: data?.name,
          task_description: data?.description,
          link: process.env.APP_URL + `/tasks`,
        },
        "task_assign",
        companyId
      );
      /**  END MAIL*/
    }

    if (req?.files?.length) {
      for (const file of req.files) {
        let documentObj = {};
        const file_extension = file.originalname.slice(((file.originalname.lastIndexOf(".") - 1) >>> 0) + 2);
        documentObj.taskId = newTask.taskId;
        documentObj.fileType = checkFileType(file_extension);
        documentObj.filePath = file.location;
        documentObj.createdBy = documentObj.updatedBy = req?.user?.userId;
        documentObj.companyId = req?.user?.companyId;

        const newTaskDocument = await TaskDocuments.create(documentObj);
      }
    }

    // Update Project Status
    const project = await Project.findOne({
      where: { projectId: data?.projectId, projectStatus: "completed" },
    });
    if (project) {
      project.projectStatus = "inProgress";
      project.save();
    }

    return res.status(200).json({ status: 200, data: newTask });
  } catch (error) {
    console.error("Error creating Task:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateTaskEndDate = async (req, res) => {
  const taskId = req?.params?.id;
  try {
    let data = req.body;

    if (!(data && data.endDate)) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;

    const updatedData = await Task.update(data, {
      where: { taskId: taskId },
    }).then(() => {
      return Task.findByPk(taskId);
    });

    if (data?.userId) {
      const updateTaskDetail = await TaskDetail.findAll({
        where: { taskId: taskId },
      });
      if (updateTaskDetail?.length === 1) {
        const updatedData = await TaskDetail.update(
          {
            userId: data.userId,
          },
          {
            where: { taskId: taskId },
          }
        );
      }
    }
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error updating Task:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.reopenTask = async (req, res) => {
  const taskId = req?.params?.id;
  try {
    let data = req.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;

    const updatedData = await Task.update(
      {
        isReopen: true,
        taskStatus: "pending",
        endDate: data?.endDate,
        reopenDate: new Date(),
      },
      {
        where: { taskId: taskId },
      }
    ).then(() => {
      return Task.findByPk(taskId);
    });

    let taskDetail = {
      taskId: updatedData.taskId,
      prefix: "H_" + updatedData.name.replace(" ", "").slice(0, 4).toUpperCase(),
      projectId: updatedData.projectId,
      userId: data.userId,
      startDate: new Date(),
      description: data.description,
      assignedBy: req?.user?.userId,
      createdBy: req?.user?.userId,
      updatedBy: req?.user?.userId,
      companyId: req?.user?.companyId,
    };

    const newTaskDetail = await TaskDetail.create(taskDetail);

    if (req?.files?.length) {
      for (const file of req.files) {
        let documentObj = {};
        const file_extension = file.originalname.slice(((file.originalname.lastIndexOf(".") - 1) >>> 0) + 2);
        documentObj.taskDetailId = newTaskDetail.taskDetailId;
        documentObj.fileType = checkFileType(file_extension);
        documentObj.filePath = file.location;
        documentObj.createdBy = documentObj.updatedBy = req?.user?.userId;
        documentObj.companyId = req?.user?.companyId;

        await TaskDetailDocuments.create(documentObj);
      }
    }
    return res.status(200).json({ status: 200, data: updatedData });
  } catch (error) {
    console.error("Error reopen Task:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.sendTaskMail = async (req, data, templateId, companyId) => {
  try {
    // Check for an existing email template for the company
    let sampleData = await EmailTemplate.findOne({
      where: {
        templateStatus: true,
        templateId: templateId,
        companyId: companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: templateId,
          isEmailMasterTemplate: true,
          status: true,
          isActive: true,
        },
      });

      // // Clone and create a company-specific template
      // let data = JSON.parse(JSON.stringify(sampleData));
      // delete data.id;
      // data.createdBy = data.updatedBy = req?.user?.userId;
      // data.companyId = companyId;

      // const ipv4Address = getIpAddress(req);
      // data.ipAddress = ipv4Address;

      // sampleData = await EmailTemplate.create(data);
      let sendData = {
        templateId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        templateStatus: 1,
        status: 1,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: companyId,
      };

      sampleData = await EmailTemplate.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    const receiver = await User.findOne({
      where: { userId: data?.userId },
    });
    const project = await Project.findOne({
      where: { projectId: data.projectId },
    });

    const replacements = {
      company_logo: data?.company_logo,
      employee_name: receiver.firstName + (receiver?.lastName ? " " + receiver.lastName : ""),
      assigner_employee_name: data?.assigner_employee_name,
      project_name: project?.name || "",
      task_title: data?.task_title || "",
      task_description: data?.task_description || "",
      link: data?.link || "",
    };

    if (haveToSend) {
      // Replace placeholders in the email body with actual values
      const body = replacePlaceholders(sampleData.body, replacements);

      sendMail(req?.user?.companyId, receiver?.email, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};
