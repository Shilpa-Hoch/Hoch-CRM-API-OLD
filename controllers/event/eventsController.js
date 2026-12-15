const { Op } = require("sequelize");
const { addErrorHandling } = require("../../common/errorHandling");
const { paginate } = require("../../common/pagination");
const { replacePlaceholders, sendMail } = require("../../common/sendMail");
const { Event, User, EmailTemplate, SampleTemplate, MeetingUser, EmailNotification } = require("../../config/database");
const { addNotification } = require("../notification/notificationController");
const moment = require("moment/moment");

module.exports.getEvents = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "startDate";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let year = req.query.year;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    let date = new Date();

    if (req?.query?.date) {
      date = new Date(req?.query?.date);
    }

    query["startDate"] = {
      [Op.gte]: new Date(date.getFullYear(), date.getMonth(), 1), // Start of current month
      [Op.lt]: new Date(date.getFullYear(), date.getMonth() + 1, 1), // Start of next month
    };

    const events = await Event.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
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
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...events?.rows],
      count: events?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getEvent = async (req, res) => {
  const eventId = req.params.id;
  try {
    if (!eventId) {
      return res.status(400).send({ error: "Event Id Not Found" });
    }
    const event = await Event.findOne({
      where: {
        eventId: eventId,
        status: true,
        companyId: req?.user?.companyId,
      },
      include: [
        {
          model: MeetingUser,
          as: "meetingUsersDetail",
          attributes: ["userId", "eventId", "status"],
          where: {
            status: true,
          },
          required: false,
          include: [
            {
              model: User,
              as: "userDetail",
              attributes: ["firstName", "lastName"],
            },
          ],
        },
      ],
    });
    return res.status(200).json({ status: 200, data: event });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createEvent = async (req, res) => {
  try {
    let data = req.body;
    const timezone = req?.user?.companyDetail?.timeZone;

    if (!(data && data?.name && data?.startDate && data?.endDate && data?.description)) {
      return res.status(400).send({ error: "All input is required" });
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const newEvent = await Event.create(data);

    if (newEvent?.eventType === "event") {
      const userIds = await User.findAll({
        where: {
          companyId: req?.user?.companyId,
          status: true,
        },
        attributes: ["userId", "email"],
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId?.dataValues?.userId;
          notificationObj.link = `/event`;
          notificationObj.description = `A new event, ${newEvent?.name}, has been added to the calendar on  ${moment(newEvent?.startDate).format("DD/MM/YYYY")}`;

          notificationObj.heading = "Event Announcement! 🎉";
          notificationObj.priorityId = 1;
          notificationObj.type = "event";
          notificationObj.date = new Date();
          notificationObj.companyId = req?.user?.companyId;
          addNotification(notificationObj, req);
        }
      }

      if (userIds?.length) {
        for (const userId of userIds) {
          await sendEventCreateMail(
            req,
            {
              email: userId?.dataValues?.email,
              fromDate: moment(newEvent?.startDate).format("DD/MM/YYYY"),
              toDate: moment(newEvent?.endDate).format("DD/MM/YYYY"),
              company_logo: req?.user?.companyDetail?.logoImage,
              event_name: newEvent?.name,
              event_description: newEvent?.description,
              company_name: req?.user?.companyDetail?.name,
              link: newEvent?.eventLink,
            },
            "Event_create",
            req?.user?.companyId
          );
        }
      }
    }

    if (newEvent?.eventType === "meeting") {
      if (data?.userIds?.length) {
        for (const userId of data?.userIds) {
          const meetingUserObj = {
            userId: userId,
            eventId: newEvent?.eventId,
            companyId: newEvent?.companyId,
            createdBy: newEvent?.createdBy,
            updatedBy: newEvent?.updatedBy,
          };
          await MeetingUser.create(meetingUserObj);

          //send system notification
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId;
          notificationObj.link = `/event`;
          notificationObj.description = `A new meeting, ${newEvent?.name}, has been scheduled on  ${moment(newEvent?.startDate).format("DD/MM/YYYY")} ${moment(newEvent?.startTime)
            .tz(timezone)
            .format("hh:mm A")} to  ${moment(newEvent?.endDate).format("DD/MM/YYYY")} ${moment(newEvent?.endTime).tz(timezone).format("hh:mm A")} `;

          notificationObj.heading = "Meeting Announcement";
          notificationObj.priorityId = 1;
          notificationObj.type = "event";
          notificationObj.date = new Date();
          notificationObj.companyId = req?.user?.companyId;
          addNotification(notificationObj, req);

          const user = await User.findByPk(userId);

          await sendMeetingCreateMail(
            req,
            {
              email: user?.dataValues?.email,
              fromDate: moment(newEvent?.startDate).format("DD/MM/YYYY"),
              toDate: moment(newEvent?.endDate).format("DD/MM/YYYY"),
              startTime: moment(newEvent?.startTime).tz(timezone).format("hh:mm A"),
              endTime: moment(newEvent?.endTime).tz(timezone).format("hh:mm A"),
              company_logo: req?.user?.companyDetail?.logoImage,
              event_name: newEvent?.name,
              event_description: newEvent?.description,
              company_name: req?.user?.companyDetail?.name,
              link: newEvent?.eventLink,
            },
            "meeting_create",
            req?.user?.companyId
          );
        }
      }
    }

    return res.status(200).json({ status: 200, data: newEvent });
  } catch (error) {
    console.error("Error creating event:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const sendEventCreateMail = async (req, data, templateId, companyId) => {
  try {
    // Send Mail
    // const emailTemplate = await EmailTemplate.findOne({
    //   where: {
    //     templateStatus: true,
    //     templateId: templateId,
    //     companyId: companyId,
    //   },
    // });
    // if (emailTemplate) {
    //   const replacements = {};
    //   const body = replacePlaceholders(emailTemplate?.body, replacements);
    //   sendMail(
    //     req?.user?.companyId,
    //     data?.email,
    //     emailTemplate?.subject,
    //     body,
    //     emailTemplate?.cc,
    //     emailTemplate?.bcc
    //   );
    // } else {
    //   console.error("Email template not found:");
    // }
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
      let sendData = {
        templateId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        templateStatus: true,
        status: true,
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

    const replacements = {
      fromDate: data?.fromDate,
      toDate: data?.toDate,
      company_logo: data?.company_logo,
      event_name: data?.event_name,
      event_description: data?.event_description,
      company_name: data?.company_name,
      link: data?.link,
    };

    if (haveToSend) {
      const body = replacePlaceholders(sampleData?.body, replacements);

      sendMail(req?.user?.companyId, data.email, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};

const sendEventUpdateMail = async (req, data, templateId, companyId) => {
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

      let sendData = {
        templateId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        templateStatus: true,
        status: true,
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

    const replacements = {
      fromDate: data?.fromDate,
      toDate: data?.toDate,
      company_logo: data?.company_logo,
      event_name: data?.event_name,
      event_description: data?.event_description,
      company_name: data?.company_name,
      link: data?.link,
    };

    if (haveToSend) {
      const body = replacePlaceholders(sampleData?.body, replacements);

      sendMail(req?.user?.companyId, data.email, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};

const sendMeetingCreateMail = async (req, data, templateId, companyId) => {
  try {
    // Send Mail

    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        isActive: true,
        emailNotificationId: templateId,
        companyId: companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: templateId,
          isEmailMasterTemplate: false,
          isCrmManageNotification: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template

      let sendData = {
        emailNotificationId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        isActive: true,
        status: true,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: companyId,
      };

      sampleData = await EmailNotification.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    const replacements = {
      fromDate: data?.fromDate,
      toDate: data?.toDate,
      startTime: data?.startTime,
      endTime: data?.endTime,
      company_logo: data?.company_logo,
      meeting_name: data?.event_name,
      meeting_description: data?.event_description,
      company_name: data?.company_name,
      link: data?.link,
    };
    if (haveToSend) {
      const body = replacePlaceholders(sampleData?.body, replacements);

      sendMail(req?.user?.companyId, data.email, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};

const sendMeetingUpdateMail = async (req, data, templateId, companyId) => {
  try {
    // Send Mail

    // Check for an existing email template for the company
    let sampleData = await EmailNotification.findOne({
      where: {
        isActive: true,
        emailNotificationId: templateId,
        companyId: companyId,
      },
    });

    let haveToSend = true;

    if (!sampleData) {
      // If no company-specific template, fallback to the default template
      sampleData = await SampleTemplate.findOne({
        where: {
          emailNotificationId: templateId,
          isEmailMasterTemplate: false,
          isCrmManageNotification: false,
          status: true,
          isActive: true,
        },
      });

      // Clone and create a company-specific template

      let sendData = {
        emailNotificationId: sampleData?.emailNotificationId,
        name: sampleData?.name,
        subject: sampleData?.subject,
        body: sampleData?.body,
        isActive: true,
        status: true,
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: companyId,
      };

      sampleData = await EmailNotification.create(sendData);
    } else {
      if (!sampleData?.isSend) {
        haveToSend = false;
      }
    }

    const replacements = {
      fromDate: data?.fromDate,
      toDate: data?.toDate,
      startTime: data?.startTime,
      endTime: data?.endTime,
      company_logo: data?.company_logo,
      meeting_name: data?.event_name,
      meeting_description: data?.event_description,
      company_name: data?.company_name,
      link: data?.link,
    };
    if (haveToSend) {
      const body = replacePlaceholders(sampleData?.body, replacements);

      sendMail(req?.user?.companyId, data.email, sampleData?.subject, body, sampleData?.cc, sampleData?.bcc);
    }
  } catch (error) {
    console.error("Error in send mail:", error);
  }
};
module.exports.updateEvent = async (req, res) => {
  const eventId = req.params.id;
  const data = req.body;
  try {
    const timezone = req?.user?.companyDetail?.timeZone;
    if (!(data && data?.name && data?.startDate && data?.endDate && data?.description)) {
      return res.status(400).send({ error: "All input is required" });
    }

    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedEvent = await Event.update(data, {
      where: {
        eventId: eventId,
      },
    }).then(() => {
      return Event.findByPk(eventId);
    });

    if (data?.userIds?.length) {
      const memberDetails = await MeetingUser.findAll({
        where: { eventId: eventId, status: true },
      });
      const itemsData = memberDetails.map((item) => item.dataValues);

      const existingMemberIds = itemsData.map((item) => item.userId);

      const itemsToDelete = existingMemberIds.filter((oldItem) => !data?.userIds.includes(oldItem));
      const itemsToCreate = data?.userIds.filter((newItem) => !existingMemberIds.includes(newItem));

      if (itemsToDelete.length) {
        for (const userId of itemsToDelete) {
          await MeetingUser.update(
            { status: false },
            {
              where: { eventId: eventId, userId: userId },
            }
          );
        }
      }

      if (itemsToCreate?.length) {
        for (const userId of itemsToCreate) {
          await MeetingUser.create({
            userId: userId,
            eventId: eventId,
            companyId: updatedEvent.companyId,
            createdBy: updatedEvent?.createdBy,
            updatedBy: updatedEvent?.updatedBy,
          });
        }
      }
    }

    if (updatedEvent?.eventType === "event") {
      const userIds = await User.findAll({
        where: {
          companyId: req?.user?.companyId,
          status: true,
        },
        attributes: ["userId", "email"],
      });

      if (userIds?.length) {
        for (const userId of userIds) {
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId?.dataValues?.userId;
          notificationObj.link = `/event`;
          notificationObj.description = `An event, ${updatedEvent?.name}, has been added to the calendar on  ${moment(updatedEvent?.startDate).format("DD/MM/YYYY")}`;

          notificationObj.heading = "Event Announcement! 🎉";
          notificationObj.priorityId = 1;
          notificationObj.type = "event";
          notificationObj.date = new Date();
          notificationObj.companyId = req?.user?.companyId;
          addNotification(notificationObj, req);
        }
      }

      if (userIds?.length) {
        for (const userId of userIds) {
          await sendEventUpdateMail(
            req,
            {
              email: userId?.dataValues?.email,
              fromDate: moment(updatedEvent?.startDate).format("DD/MM/YYYY"),
              toDate: moment(updatedEvent?.endDate).format("DD/MM/YYYY"),
              company_logo: req?.user?.companyDetail?.logoImage,
              event_name: updatedEvent?.name,
              event_description: updatedEvent?.description,
              company_name: req?.user?.companyDetail?.name,
              link: updatedEvent?.eventLink,
            },
            "Event_update",
            req?.user?.companyId
          );
        }
      }
    }

    if (updatedEvent?.eventType === "meeting") {
      const meetingUserIds = await MeetingUser.findAll({
        where: { eventId: eventId, status: true },
        attributes: ["userId"],
      });

      if (meetingUserIds?.length) {
        let meetingUserIdsArr = meetingUserIds?.map((usr) => usr?.userId);
        for (const userId of meetingUserIdsArr) {
          //send system notification
          const notificationObj = {};
          notificationObj.senderId = req?.user?.userId;
          notificationObj.receiverId = userId;
          notificationObj.link = `/event`;
          notificationObj.description = `A meeting, ${updatedEvent?.name}, has been scheduled on  ${moment(updatedEvent?.startDate).format("DD/MM/YYYY")} ${moment(
            updatedEvent?.startTime
          )
            .tz(timezone)
            .format("hh:mm A")} to  ${moment(updatedEvent?.endDate).format("DD/MM/YYYY")} ${moment(updatedEvent?.endTime).tz(timezone).format("hh:mm A")} `;

          notificationObj.heading = "Meeting Announcement";
          notificationObj.priorityId = 1;
          notificationObj.type = "event";
          notificationObj.date = new Date();
          notificationObj.companyId = req?.user?.companyId;
          addNotification(notificationObj, req);

          const user = await User.findByPk(userId);

          await sendMeetingUpdateMail(
            req,
            {
              email: user?.dataValues?.email,
              fromDate: moment(updatedEvent?.startDate).format("DD/MM/YYYY"),
              toDate: moment(updatedEvent?.endDate).format("DD/MM/YYYY"),
              startTime: moment(updatedEvent?.startTime).tz(timezone).format("hh:mm A"),
              endTime: moment(updatedEvent?.endTime).tz(timezone).format("hh:mm A"),
              company_logo: req?.user?.companyDetail?.logoImage,
              event_name: updatedEvent?.name,
              event_description: updatedEvent?.description,
              company_name: req?.user?.companyDetail?.name,
              link: updatedEvent?.eventLink,
            },
            "meeting_update",
            req?.user?.companyId
          );
        }
      }
    }
    return res.status(200).json({ status: 200, data: updatedEvent });
  } catch (error) {
    console.error("Error update event:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateEventStatus = async (req, res) => {
  const eventId = req.params.id;
  const status = req.params.status;
  try {
    if (!status || !["true", "false"].includes(status)) {
      return res.status(400).send({ error: "Event Status is required/invalid" });
    }

    const updatedEvent = await Event.update(
      { isActive: status, updatedBy: req?.user?.userId },
      {
        where: {
          eventId: eventId,
        },
      }
    ).then(() => {
      return Event.findByPk(eventId);
    });
    return res.status(200).json({ status: 200, data: updatedEvent });
  } catch (error) {
    console.error("Error update event status:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteEvent = async (req, res) => {
  const eventId = req.params.id;
  try {
    const event = await Event.findByPk(eventId);
    if (!event) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }
    const updatedEvent = await Event.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          eventId: eventId,
        },
      }
    ).then(() => {
      return Event.findByPk(eventId);
    });
    return res.status(200).json({ status: 200, data: updatedEvent });
  } catch (error) {
    console.error("Error delete event:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
