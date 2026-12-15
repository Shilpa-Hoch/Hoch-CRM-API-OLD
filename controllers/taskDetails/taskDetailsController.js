const { Op } = require("sequelize");
const { checkFileType } = require("../../common/checkFileType");
const { paginate } = require("../../common/pagination");
const moment = require("moment/moment");
const { CategoryMaster, PriorityMaster, Project, Task, TaskDetail, TaskDetailDocuments, TaskDocuments, User, Employee, DesignationMaster } = require("../../config/database");
const { addNotification } = require("../notification/notificationController");
const { sendTaskMail } = require("../tasks/tasksController");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getTaskDetails = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "taskDetailId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    const filterAssignTask = req?.query?.filterAssignTask;

    let order = [sort, sortOrder];
    if (sort === "assignedBy") {
      order = [{ model: User, as: "assignedByUser" }, "firstName", sortOrder];
    }
    if (sort === "developername") {
      order = [{ model: User, as: "userName" }, "firstName", sortOrder];
    }
    const taskId = req.params.taskId;

    const authUser = req?.user;
    let query = {
      status: true,
      taskId: taskId,
      companyId: req?.user?.companyId,
    };

    // if (!authUser?.isAdmin) {
    // query["userId"] = authUser.userId;
    // }

    if (filterAssignTask === "assignedToMe") {
      query["userId"] = authUser.userId;
    }

    if (filterAssignTask === "assignedByMe") {
      query["assignedBy"] = authUser.userId;
    }

    const tasks = await TaskDetail.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name", "projectId", "prefix"],
        },

        {
          model: Task,
          as: "mainTask",
          include: [
            {
              model: TaskDocuments,
              as: "taskDocuments",
              attributes: ["fileType", "filePath"], // Specify the attributes you want to retrieve from the TaskDocuments model
            },
          ],

          attributes: ["name", "startDate", "endDate"],
        },
        {
          model: TaskDetailDocuments,
          as: "taskDetailDocuments",
          attributes: ["fileType", "filePath"], // Specify the attributes you want to retrieve from the TaskDetailDocuments model
        },
        {
          model: User,
          as: "assignedByUser",
          attributes: ["firstName", "lastName", "profileImage"],
        },
        {
          model: User,
          as: "userName",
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
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...tasks?.rows],
      count: tasks?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTaskDetailsReport = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "taskDetailId";
    const sortOrder = req?.query?.sortOrder || "ASC";
    let order = [sort, sortOrder];

    const assignedBy = req?.query?.assignedBy;
    const assignedTo = req?.query?.assignedTo;

    const assignedByDesignation = req?.query?.assignedByDesignation;
    const assignedToDesignation = req?.query?.assignedToDesignation;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;
    const projectId = req?.query?.projectId;
    const taskStatus = req?.query?.taskStatus;

    const priorityId = req?.query?.priorityId;
    const categoryId = req?.query?.categoryId;

    const authUser = req?.user;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (priorityId) {
      query["$mainTask->priorityDetail.priorityId$"] = priorityId;
    }

    if (categoryId) {
      query["$mainTask->categoryDetail.categoryId$"] = categoryId;
    }

    if (assignedTo) {
      query["userId"] = assignedTo;
    }

    if (assignedBy) {
      query["assignedBy"] = assignedBy;
    }

    if (assignedToDesignation) {
      query["$userName->employeeData.designationId$"] = assignedToDesignation;
    }

    if (assignedByDesignation) {
      query["$assignedByUser->employeeData.designationId$"] = assignedByDesignation;
    }

    if (!authUser?.isAdmin) {
      query[Op.or] = [{ userId: authUser.userId }, { assignedBy: authUser.userId }];

      if (assignedBy) {
        query["assignedBy"] = assignedBy;
        query["userId"] = authUser.userId;
      }

      if (assignedTo) {
        query["userId"] = assignedTo;
        query["assignedBy"] = authUser.userId;
      }
    } else if (userId) {
      query[Op.or] = [{ userId: userId }, { assignedBy: userId }];
    }

    if (projectId) {
      query["projectId"] = projectId;
    }

    if (taskStatus) {
      query["taskStatus"] = taskStatus;
    }

    // const date = new Date(req?.query?.date) || new Date();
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

    const tasks = await TaskDetail.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name"],
        },
        {
          model: Task,
          as: "mainTask",
          include: [
            {
              model: PriorityMaster,
              as: "priorityDetail",
              attributes: ["priorityId", "name"], // Specify the attributes you want to retrieve from the Priority model
            },
            {
              model: CategoryMaster,
              as: "categoryDetail",
              attributes: ["categoryId", "name"], // Specify the attributes you want to retrieve from the Category model
            },
          ],
          attributes: ["name", "startDate", "endDate", "description"],
        },
        {
          model: User,
          as: "assignedByUser",
          attributes: ["firstName", "lastName"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["designationId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["name"],
                },
              ],
            },
          ],
        },
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["designationId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["name"],
                },
              ],
            },
          ],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...tasks?.rows],
      count: tasks?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getTaskDetailsReportExport = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "taskDetailId";
    const sortOrder = req?.query?.sortOrder || "ASC";
    let order = [sort, sortOrder];

    const assignedBy = req?.query?.assignedBy;
    const assignedTo = req?.query?.assignedTo;

    const assignedByDesignation = req?.query?.assignedByDesignation;
    const assignedToDesignation = req?.query?.assignedToDesignation;

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    const userId = req?.query?.userId;
    const projectId = req?.query?.projectId;
    const taskStatus = req?.query?.taskStatus;

    const priorityId = req?.query?.priorityId;
    const categoryId = req?.query?.categoryId;

    const authUser = req?.user;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (priorityId) {
      query["$mainTask->priorityDetail.priorityId$"] = priorityId;
    }

    if (categoryId) {
      query["$mainTask->categoryDetail.categoryId$"] = categoryId;
    }

    if (assignedTo) {
      query["userId"] = assignedTo;
    }

    if (assignedBy) {
      query["assignedBy"] = assignedBy;
    }

    if (assignedToDesignation) {
      query["$userName->employeeData.designationId$"] = assignedToDesignation;
    }

    if (assignedByDesignation) {
      query["$assignedByUser->employeeData.designationId$"] = assignedByDesignation;
    }

    if (!authUser?.isAdmin) {
      query[Op.or] = [{ userId: authUser.userId }, { assignedBy: authUser.userId }];

      if (assignedBy) {
        query["assignedBy"] = assignedBy;
        query["userId"] = authUser.userId;
      }

      if (assignedTo) {
        query["userId"] = assignedTo;
        query["assignedBy"] = authUser.userId;
      }
    } else if (userId) {
      query[Op.or] = [{ userId: userId }, { assignedBy: userId }];
    }

    if (projectId) {
      query["projectId"] = projectId;
    }

    if (taskStatus) {
      query["taskStatus"] = taskStatus;
    }

    // const date = new Date(req?.query?.date) || new Date();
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

    const tasks = await TaskDetail.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name"],
        },
        {
          model: Task,
          as: "mainTask",
          include: [
            {
              model: PriorityMaster,
              as: "priorityDetail",
              attributes: ["priorityId", "name"], // Specify the attributes you want to retrieve from the Priority model
            },
            {
              model: CategoryMaster,
              as: "categoryDetail",
              attributes: ["categoryId", "name"], // Specify the attributes you want to retrieve from the Category model
            },
          ],
          attributes: ["name", "startDate", "endDate", "description"],
        },
        {
          model: User,
          as: "assignedByUser",
          attributes: ["firstName", "lastName"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["designationId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["name"],
                },
              ],
            },
          ],
        },
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName"],
          include: [
            {
              model: Employee,
              as: "employeeData",
              attributes: ["designationId"],
              include: [
                {
                  model: DesignationMaster,
                  as: "designation",
                  attributes: ["name"],
                },
              ],
            },
          ],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      data: tasks,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getTaskDetail = async (req, res) => {
  try {
    const taskId = req.params.taskId;
    const taskDetailId = req.params.id;

    const task = await TaskDetail.findOne({
      where: {
        taskDetailId: taskDetailId,
        taskId: taskId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: Project,
          as: "projectDetail",
          attributes: ["name", "projectId", "prefix"],
        },

        {
          model: Task,
          as: "mainTask",
          include: [
            {
              model: PriorityMaster,
              as: "priorityDetail",
              attributes: ["priorityId", "name"], // Specify the attributes you want to retrieve from the Priority model
            },
            {
              model: CategoryMaster,
              as: "categoryDetail",
              attributes: ["categoryId", "name"], // Specify the attributes you want to retrieve from the Category model
            },
            {
              model: TaskDocuments,
              as: "taskDocuments",
              attributes: ["fileType", "filePath"], // Specify the attributes you want to retrieve from the TaskDocuments model
            },
          ],

          attributes: ["name", "startDate", "endDate", "description"],
        },
        {
          model: TaskDetailDocuments,
          as: "taskDetailDocuments",
          attributes: ["fileType", "filePath"], // Specify the attributes you want to retrieve from the TaskDetailDocuments model
        },
        {
          model: User,
          as: "assignedByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "userName",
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
      ],
    });

    if (task === null) {
      return res.status(404).send({
        status: 404,
        error: "TaskDetail not found",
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

module.exports.updateTaskDetailStatus = async (req, res) => {
  const taskDetailId = req.params.id;
  try {
    let data = req?.body;
    const taskStatus = req.params.taskStatus;
    if (!taskStatus || !["inProgress", "onHold", "assigned", "completed"].includes(taskStatus)) {
      return res.status(400).send({ error: "Task Status is required/invalid" });
    }

    if (taskStatus === "onHold" && !data.holdReason) {
      return res.status(400).send({ error: "Reason is required" });
    }

    let query = {
      taskStatus: taskStatus,
      updatedBy: req?.user?.userId,
    };

    const taskDetail = await TaskDetail.findByPk(taskDetailId);
    if (!taskDetail) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const mainTask = await Task.findOne({
      where: { taskId: taskDetail?.taskId },
    });
    const companyAdmin = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });
    if (taskStatus === "assigned") {
      if (!(data && data.userId)) {
        return res.status(400).send({ error: "Enter required data" });
      }

      data.taskId = taskDetail.taskId;
      data.prefix = taskDetail.prefix;
      data.projectId = taskDetail.projectId;
      data.assignedBy = req?.user?.userId;
      data.createdBy = data.updatedBy = req?.user?.userId;
      data.companyId = req?.user?.companyId;

      const newTaskDetail = await TaskDetail.create(data);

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

      const notificationObj = {
        senderId: req?.user?.userId,
        receiverId: data?.userId,
        link: `/tasks/${taskDetail?.taskId}`,
        description: `Task assigned by ${req?.user?.firstName || ""} ${req?.user?.lastName ? req?.user?.lastName : ""}`,
        heading: mainTask?.name,
        priorityId: mainTask?.priorityId,
        type: "task",
        date: new Date(),
        companyId: req?.user?.companyId,
      };
      const companyId = req?.user?.companyId;

      addNotification(notificationObj, req);

      if (req?.user?.userId !== companyAdmin?.userId && data?.userId.toString() !== companyAdmin?.userId?.toString()) {
        const adminNotificationObj = {
          senderId: req?.user?.userId,
          receiverId: companyAdmin?.userId,
          link: `/tasks/${taskDetail?.taskId}`,
          description: `Task assigned by ${req?.user?.firstName || ""} ${req?.user?.lastName ? req?.user?.lastName : ""}`,
          heading: mainTask?.name,
          priorityId: mainTask?.priorityId,
          type: "task",
          date: new Date(),
          companyId: req?.user?.companyId,
        };

        addNotification(adminNotificationObj, req);
      }
      sendTaskMail(
        req,
        {
          company_logo: req?.user?.companyDetail?.logoImage,
          assigner_employee_name: `${req?.user?.firstName} ${req?.user?.lastName ? req?.user?.lastName : ""}`,
          userId: data?.userId,
          projectId: taskDetail?.projectId,
          task_title: mainTask?.name,
          task_description: mainTask?.description,
          link: process.env.APP_URL + `/tasks`,
        },
        "task_assign",
        companyId
      );

      query["endDate"] = new Date();
    }

    if (taskStatus === "completed") {
      query["finalStatus"] = "completed";
      query["endDate"] = new Date();
    }

    if (taskStatus === "completed" || taskStatus === "inProgress" || taskStatus === "onHold") {
      await Task.update(
        { taskStatus: taskStatus, updatedBy: req?.user?.userId },
        {
          where: {
            taskId: taskDetail.taskId,
          },
        }
      );
    }

    if (taskStatus === "onHold") {
      query["holdReason"] = data.holdReason;
    }

    if (taskDetail.taskStatus === "pending" && taskStatus === "inProgress") {
      query["startDate"] = new Date();
    }

    const updatedTaskDetail = await TaskDetail.update(query, {
      where: {
        taskDetailId: taskDetailId,
      },
    }).then(() => {
      return TaskDetail.findByPk(taskDetailId, {
        include: [
          {
            model: Project,
            as: "projectDetail",
            attributes: ["name", "projectId", "prefix"],
          },
          {
            model: Task,
            as: "mainTask",
            attributes: ["name", "startDate", "endDate"],
          },
          {
            model: User,
            as: "assignedByUser",
            attributes: ["firstName", "lastName"],
          },
          {
            model: User,
            as: "userName",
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
        ],
      });
    });

    if (taskStatus === "completed") {
      const notificationObj = {
        senderId: req?.user?.userId,
        receiverId: mainTask?.createdBy,
        link: `/tasks/${taskDetail?.taskId}`,
        description: `Task completed by ${req?.user?.firstName || ""} ${req?.user?.lastName ? req?.user?.lastName : ""}`,
        heading: mainTask?.name,
        priorityId: mainTask?.priorityId,
        type: "task",
        date: new Date(),
        companyId: req?.user?.companyId,
      };
      const companyId = req?.user?.companyId;

      addNotification(notificationObj, req);

      // Only send admin notification if admin is not already in group members
      if (req?.user?.userId !== companyAdmin?.userId && mainTask?.createdBy.toString() !== companyAdmin?.userId?.toString()) {
        const adminNotificationObj = {
          senderId: req?.user?.userId,
          receiverId: companyAdmin?.userId,
          link: `/tasks/${taskDetail?.taskId}`,
          description: `Task completed by ${req?.user?.firstName || ""} ${req?.user?.lastName ? req?.user?.lastName : ""}`,
          heading: mainTask?.name,
          priorityId: mainTask?.priorityId,
          type: "task",
          date: new Date(),
          companyId: req?.user?.companyId,
        };
        addNotification(adminNotificationObj, req);
      }
      await sendTaskMail(
        req,
        {
          company_logo: req?.user?.companyDetail?.logoImage,
          assigner_employee_name: `${req?.user?.firstName}${req?.user?.lastName ? ` ${req.user.lastName}` : ""}`,
          userId: mainTask?.createdBy,
          projectId: taskDetail?.projectId,
          task_title: mainTask?.name,
          task_description: mainTask?.description,
          link: process.env.APP_URL + `/tasks/${taskDetail?.taskId}`,
        },
        "task_completed",
        companyId
      );
    }

    // Update Project Status
    const project = await Project.findOne({
      where: { projectId: taskDetail?.projectId },
    });
    if (["inProgress", "onHold", "assigned"]?.includes(taskStatus)) {
      if (project && project?.projectStatus === "pending") {
        project.projectStatus = "inProgress";
        await project.save();
      }
    } else if (taskStatus === "completed") {
      let taskRes = await Task.findAll({
        where: { projectId: taskDetail?.projectId },
      });
      const itemsData = taskRes.map((item) => item.dataValues);
      if (itemsData?.every((item) => item?.taskStatus === "completed")) {
        project.projectStatus = "completed";
        await project.save();
      }
    }

    return res.status(200).json({ status: 200, data: updatedTaskDetail });
  } catch (error) {
    console.error("Error update taskDetail:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
