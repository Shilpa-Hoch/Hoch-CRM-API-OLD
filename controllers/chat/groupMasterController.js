const { Op, Sequelize } = require("sequelize");
const {
  User,
  GroupMaster,
  GroupMember,
  ChatMessage,
  GroupMemberHistory,
  GroupMemberHistoryMaster,
  GroupMessageStatus,
  FavouriteChat,
  sequelize,
} = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");
const { addNotification } = require("../notification/notificationController");

// module.exports.getGroups = async (req, res) => {
//   try {
//     const sort = req?.query?.sortedColumn || "groupMasterId";
//     const sortOrder = req?.query?.sortOrder || "DESC";
//     const search = req?.query?.search;

//     let order = [sort, sortOrder];
//     const authUser = req?.user;

//     let includes = [];
//     let query = { status: true, companyId: req?.user?.companyId };

//     // if (!authUser?.isAdmin) {
//     includes = [
//       {
//         model: GroupMember,
//         as: "groupMembers",
//         attributes: ["userId"],
//         where: { userId: authUser?.userId, leftChat: false, status: true },
//       },
//     ];
//     // }

//     if (search) {
//       query["name"] = {
//         [Op.like]: "%" + search + "%",
//       };
//     }

//     const groups = await GroupMaster.findAll({
//       where: query,
//       include: includes,
//       order: [order],
//     });

//     // Add unread message counts for each group
//     for (let group of groups) {
//       // Count unread messages
//       const groupMemberDetail = await GroupMember.findOne({
//         where: {
//           userId: authUser.userId,
//           groupMasterId: group?.groupMasterId,
//         },
//       });
//       const groupMembersCount = await GroupMember.count({
//         where: {
//           groupMasterId: group?.groupMasterId,
//         },
//       });
//       // Fetch all chatIds for the current groupMasterId
//       const chatIds = await ChatMessage.findAll({
//         where: {
//           groupMasterId: group.groupMasterId,
//           status: true,
//         },
//         attributes: ["chatId"], // Only select the chatId field
//       });

//       // Extract chatIds as an array of integers
//       const chatIdArray = chatIds.map((chat) => chat.chatId);
//       const unreadCount = await GroupMessageStatus.count({
//         where: {
//           chatId: {
//             [Op.in]: chatIdArray.length > 0 ? chatIdArray : [null], // Use the fetched chatId array, default to [null] if empty
//           },
//           isRead: false,
//           groupMemberId: {
//             [Op.eq]: groupMemberDetail?.groupMemberId, // Exclude messages read by the current user
//           },
//         },
//       });
//       group.dataValues.unreadMessageCount = unreadCount; // Attach count to the group

//       // Fetch the last message

//       let lastMessageIncludes = [
//         {
//           model: User,
//           as: "senderDetail",
//           attributes: ["userId", "firstName", "lastName", "profileImage"],
//         },
//         {
//           model: GroupMemberHistoryMaster,
//           as: "groupMemberHistory",
//           attributes: [
//             "groupMemberHistoryMasterId",
//             "userMasterStatus",
//             "groupName",
//           ],
//           required: false,
//           include: [
//             {
//               model: GroupMemberHistory,
//               as: "groupMemberStatusHistories",
//               attributes: ["userId", "isSelf"], // Adjust attributes as per your User model
//               include: [
//                 {
//                   model: User,
//                   as: "memberDetail",
//                   attributes: [
//                     "userId",
//                     "firstName",
//                     "lastName",
//                     "profileImage",
//                   ], // Adjust attributes as per your User model
//                 },
//               ],
//             },
//           ],
//         },
//       ];
//       if (groupMembersCount > 1) {
//         lastMessageIncludes.push({
//           model: GroupMessageStatus,
//           as: "groupMessageVisibleStatus",
//           attributes: ["groupMemberId", "chatId", "messageReadDate", "isRead"],
//           where: {
//             [Op.or]: [
//               {
//                 groupMemberId: groupMemberDetail?.groupMemberId,
//                 isVisible: true,
//               },
//               Sequelize.literal(
//                 `ChatMessage.groupMemberId = ${groupMemberDetail?.groupMemberId} and ChatMessage.isVisibleToSender = 1`
//               ),
//             ],
//           },
//           // required: false, // Makes the inclusion optional
//         });
//       }

//       const lastMessage = await ChatMessage.findOne({
//         where: {
//           groupMasterId: group.groupMasterId,
//           status: true,
//         },
//         order: [["createdAt", "DESC"]], // Order by creation date to get the last message
//         limit: 1,
//         include: lastMessageIncludes,
//       });

//       const favChat = await FavouriteChat.findOne({
//         where: {
//           status: true,
//           groupMasterId: group.groupMasterId,
//           userId: authUser?.userId,
//         },
//         attributes: ["favouriteChatId", "groupMasterId", "userId", "status"],
//       });

//       group.dataValues.lastMessage = lastMessage || null; // Attach the last message to the group
//       group.dataValues.favChat = favChat?.dataValues;
//     }

//     // // Sort groups based on the latest message's `createdAt` in descending order
//     // groups?.sort((a, b) => {
//     //   const lastMessageA = a.dataValues?.lastMessage?.createdAt || 0;
//     //   const lastMessageB = b.dataValues?.lastMessage?.createdAt || 0;
//     //   return new Date(lastMessageB) - new Date(lastMessageA); // Sort in descending order
//     // });

//     // Sort groups based on favChat and lastMessage createdAt
//     groups?.sort((a, b) => {
//       // Check if both have favChat
//       const aHasFavChat = a.dataValues?.favChat ? 1 : 0;
//       const bHasFavChat = b.dataValues?.favChat ? 1 : 0;

//       // Prioritize favChat first
//       if (aHasFavChat !== bHasFavChat) {
//         return bHasFavChat - aHasFavChat; // favChat items remain at the top
//       }

//       // If both have the same favChat status, sort by createdAt
//       const lastMessageA = a.dataValues?.lastMessage?.createdAt
//         ? new Date(a.dataValues.lastMessage.createdAt).getTime()
//         : 0;
//       const lastMessageB = b.dataValues?.lastMessage?.createdAt
//         ? new Date(b.dataValues.lastMessage.createdAt).getTime()
//         : 0;

//       return bHasFavChat
//         ? lastMessageB - lastMessageA // Sort favChats internally by createdAt
//         : lastMessageB - lastMessageA; // Sort non-favChats dynamically by createdAt
//     });

//     //add fav sorting
//     return res.status(200).send({
//       status: 200,
//       data: groups,
//     });
//   } catch (error) {
//     console.error("Error get groups:", error);
//     let newErr = addErrorHandling(req, error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

module.exports.getGroups = async (req, res) => {
  try {
    const search = req?.query?.search;

    const authUser = req?.user;
    const userId = authUser?.userId;
    const companyId = req?.user?.companyId;

    const query = `SELECT 
      GroupMaster.groupMasterId, GroupMaster.companyId, GroupMaster.name, GroupMaster.icon, GroupMaster.status, GroupMaster.createdBy, GroupMaster.updatedBy, DATE_FORMAT(CONVERT_TZ(GroupMaster.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
      DATE_FORMAT(CONVERT_TZ(GroupMaster.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt,
        
      JSON_ARRAY(
          JSON_OBJECT(
              'userId', groupMembers.userId
          )
      ) AS groupMembers,
           
      (SELECT COUNT(*) 
       FROM GroupMessageStatuses AS GroupMessageStatus 
       WHERE GroupMessageStatus.chatId IN (
           SELECT chatId 
           FROM ChatMessages 
           WHERE ChatMessages.groupMasterId = GroupMaster.groupMasterId 
           AND ChatMessages.status = true AND ChatMessages.isMessage = true
       )
       AND GroupMessageStatus.isRead = false 
       AND GroupMessageStatus.groupMemberId = groupMembers.groupMemberId
      ) AS unreadMessageCount,
     
      (
          SELECT JSON_OBJECT(
              'favouriteChatId', FavouriteChat.favouriteChatId,
              'groupMasterId', FavouriteChat.groupMasterId,
              'userId', FavouriteChat.userId,              
              'status', CAST(FavouriteChat.status AS UNSIGNED) = 1
          ) 
          FROM FavouriteChats AS FavouriteChat 
          WHERE FavouriteChat.status = true 
          AND FavouriteChat.groupMasterId = GroupMaster.groupMasterId
          AND FavouriteChat.userId = :userId 
          LIMIT 1
      ) AS favChat,
      
      (
          SELECT JSON_OBJECT(
              'chatId',ChatMessage.chatId, 
              'companyId',ChatMessage.companyId, 
              'senderId',ChatMessage.senderId, 
              'receiverId',ChatMessage.receiverId, 
              'groupMasterId',ChatMessage.groupMasterId, 
              'groupMemberId',ChatMessage.groupMemberId, 
              'groupMemberHistoryMasterId',ChatMessage.groupMemberHistoryMasterId, 
              'uniqueId',ChatMessage.uniqueId, 
              'replyTo',ChatMessage.replyTo, 
              'contentType',ChatMessage.contentType, 
              'fileName',ChatMessage.fileName, 
              'type',ChatMessage.type, 
              'message',ChatMessage.message, 
              'isReactMessage',ChatMessage.isReactMessage, 
              'isEdited',ChatMessage.isEdited, 
              'isMessage',ChatMessage.isMessage, 
              'isSend',ChatMessage.isSend, 
              'isDeliver',ChatMessage.isDeliver, 
              'isRead',ChatMessage.isRead, 
              'messageReadDate',ChatMessage.messageReadDate, 
              'isVisibleToSender',ChatMessage.isVisibleToSender, 
              'isVisibleToReceiver',ChatMessage.isVisibleToReceiver, 
              'status',ChatMessage.status, 
              'videoRecordingDuration',ChatMessage.videoRecordingDuration, 
              'createdBy',ChatMessage.createdBy, 
              'updatedBy',ChatMessage.updatedBy, 
              'isOnlyEmojiFlag',ChatMessage.isOnlyEmojiFlag, 
              'iForwardMessageId',ChatMessage.iForwardMessageId, 
              'createdAt',DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
              'updatedAt',DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
              'senderDetail', JSON_OBJECT(
                  'userId', senderDetail.userId,
                  'firstName', senderDetail.firstName,
                  'lastName', senderDetail.lastName,
                  'profileImage', senderDetail.profileImage
              ),
              'groupMessageVisibleStatus', (
          SELECT JSON_ARRAYAGG(
            JSON_OBJECT(
              'groupMemberId', groupMessageVisibleStatus.groupMemberId,
              'chatId', groupMessageVisibleStatus.chatId,
              'isRead', groupMessageVisibleStatus.isRead,
              'messageReadDate', groupMessageVisibleStatus.messageReadDate
            )
          ) FROM GroupMessageStatuses AS groupMessageVisibleStatus
        WHERE groupMessageVisibleStatus.chatId = ChatMessage.chatId AND 
                  (
            (groupMessageVisibleStatus.groupMemberId = groupMembers.groupMemberId AND groupMessageVisibleStatus.isVisible = true) 
            OR 
                      (ChatMessage.groupMemberId = groupMembers.groupMemberId AND ChatMessage.isVisibleToSender = 1)
          )
        ),
              'groupMemberHistory', (
          SELECT
            JSON_OBJECT(
              'groupMemberHistoryMasterId', groupMemberHistory.groupMemberHistoryMasterId,
              'userMasterStatus', groupMemberHistory.userMasterStatus,
              'groupName', groupMemberHistory.groupName,
              'groupMemberStatusHistories', (
                SELECT JSON_ARRAYAGG(
                  JSON_OBJECT(
                    'userId', groupMemberStatusHistories.userId,
                    'isSelf', CAST(groupMemberStatusHistories.isSelf AS UNSIGNED) = 1,
                    'memberDetail', JSON_OBJECT(
                      'userId', memberDetail.userId,
                      'firstName', memberDetail.firstName,
                      'lastName', memberDetail.lastName,
                      'profileImage', memberDetail.profileImage
                    )
                  )
                ) FROM GroupMemberHistories AS groupMemberStatusHistories
                LEFT JOIN Users AS memberDetail 
                ON groupMemberStatusHistories.userId = memberDetail.userId
                WHERE groupMemberStatusHistories.groupMemberHistoryMasterId = groupMemberHistory.groupMemberHistoryMasterId
              )
            )
           FROM GroupMemberHistoryMasters AS groupMemberHistory
          WHERE groupMemberHistory.groupMemberHistoryMasterId = ChatMessage.groupMemberHistoryMasterId
        )
    )
          FROM 
          (
          SELECT ChatMessage.*
          FROM ChatMessages AS ChatMessage
          WHERE 
              ChatMessage.groupMasterId = GroupMaster.groupMasterId 
              AND ChatMessage.status = true 
              AND (
                  SELECT chatId 
                  FROM GroupMessageStatuses AS groupMessageVisibleStatus WHERE                    (
                          (
                              groupMessageVisibleStatus.groupMemberId = groupMembers.groupMemberId
                              AND groupMessageVisibleStatus.isVisible = true
                          ) 
                          OR (ChatMessage.groupMemberId = groupMembers.groupMemberId AND ChatMessage.isVisibleToSender = 1)
                      ) 
                      AND groupMessageVisibleStatus.chatId = ChatMessage.chatId
                  LIMIT 1
              ) IS NOT NULL
              ORDER BY ChatMessage.createdAt DESC 
              LIMIT 1
          ) AS ChatMessage
          LEFT OUTER JOIN 
              Users AS senderDetail 
              ON ChatMessage.senderId = senderDetail.userId       
  
          ORDER BY ChatMessage.createdAt DESC
      ) AS lastMessage
  FROM 
      GroupMasters AS GroupMaster
  INNER JOIN 
      GroupMembers AS groupMembers 
      ON GroupMaster.groupMasterId = groupMembers.groupMasterId 
      AND groupMembers.userId = :userId 
      AND groupMembers.leftChat = false 
      AND groupMembers.status = true
  WHERE 
      GroupMaster.status = true 
      AND GroupMaster.companyId = :companyId
      AND (
        :search = ''
        OR (GroupMaster.name LIKE CONCAT('%', :search, '%'))
      )
  ORDER BY 
      (favChat IS NOT NULL) DESC, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(lastMessage, '$.createdAt')), '1970-01-01T00:00:00.000Z') DESC, GroupMaster.groupMasterId DESC;`;

    let groups = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
        search: search ?? "", // Ensure search is always provided
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    //add fav sorting
    return res.status(200).send({
      status: 200,
      data: groups,
    });
  } catch (error) {
    console.error("Error get groups:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// module.exports.getGroupDetail = async (req, res) => {
//   const groupMasterId = req?.params?.id;
//   try {
//     const authUser = req?.user;
//     let query = {
//       status: true,
//       groupMasterId: groupMasterId,
//       companyId: req?.user?.companyId,
//     };

//     let groupDetail = await GroupMaster.findOne({
//       where: query,
//       include: [
//         {
//           model: User,
//           as: "createdByUser",
//           attributes: ["userId", "firstName", "lastName", "profileImage"],
//         },
//         {
//           model: GroupMember,
//           as: "groupMembers",
//           attributes: ["userId"],
//           where: { status: true },
//           required: false,
//           include: [
//             {
//               model: User,
//               as: "memberDetail",
//               attributes: [
//                 "userId",
//                 "firstName",
//                 "profileImage",
//                 "lastName",
//                 "isOnline",
//               ],
//               required: false,
//             },
//           ],
//         },
//       ],
//     });

//     if (groupDetail === null) {
//       return res.status(404).send({
//         status: 404,
//         error: "Group not found",
//       });
//     }

//     const favChat = await FavouriteChat.findOne({
//       where: {
//         status: true,
//         groupMasterId: groupMasterId,
//         userId: authUser?.userId,
//       },
//       attributes: ["favouriteChatId", "groupMasterId", "userId", "status"],
//     });
//     groupDetail = groupDetail?.toJSON();
//     groupDetail.favChat = favChat?.dataValues;

//     return res.status(200).send({
//       status: 200,
//       data: groupDetail,
//     });
//   } catch (error) {
//     console.error("Error get groups:", error);
//     let newErr = addErrorHandling(req, error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

module.exports.getGroupDetail = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    const userId = req?.user?.userId;
    const companyId = req?.user?.companyId;

    let query = `SELECT 
    GroupMaster.groupMasterId, 
    GroupMaster.companyId, 
    GroupMaster.name, 
    GroupMaster.icon, 
    GroupMaster.status, 
    GroupMaster.createdBy, 
    GroupMaster.updatedBy,
    DATE_FORMAT(CONVERT_TZ(GroupMaster.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
    DATE_FORMAT(CONVERT_TZ(GroupMaster.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt,
    
    JSON_OBJECT(
        'userId', createdByUser.userId,
        'firstName', createdByUser.firstName,
        'lastName', createdByUser.lastName,
        'profileImage', createdByUser.profileImage
    ) AS createdByUser,
    
    IFNULL(
        (SELECT JSON_ARRAYAGG(
            JSON_OBJECT(
                'userId', groupMembers.userId,
                'memberDetail', JSON_OBJECT(
                    'userId', memberDetail.userId,
                    'firstName', memberDetail.firstName,
                    'lastName', memberDetail.lastName,
                    'profileImage', memberDetail.profileImage,
                    'isOnline', memberDetail.isOnline,
                    'createdAt', groupMembers.createdAt
                )
            )
        ) FROM GroupMembers AS groupMembers
        LEFT JOIN Users AS memberDetail
            ON memberDetail.userId = groupMembers.userId
        WHERE groupMembers.groupMasterId = GroupMaster.groupMasterId
        AND groupMembers.status = TRUE), JSON_ARRAY()
    ) AS groupMembers,

    (
        SELECT JSON_OBJECT(
            'favouriteChatId', FavouriteChat.favouriteChatId,
            'groupMasterId', FavouriteChat.groupMasterId,
            'userId', FavouriteChat.userId,
            'status', CAST(FavouriteChat.status AS UNSIGNED) = 1
        ) 
        FROM FavouriteChats AS FavouriteChat 
        WHERE FavouriteChat.status = true 
        AND FavouriteChat.groupMasterId = GroupMaster.groupMasterId
        AND FavouriteChat.userId = :userId
        LIMIT 1
    ) AS favChat

FROM GroupMasters AS GroupMaster
LEFT OUTER JOIN Users AS createdByUser 
    ON GroupMaster.createdBy = createdByUser.userId 
WHERE 
    GroupMaster.status = TRUE 
    AND GroupMaster.groupMasterId = :groupMasterId
    AND GroupMaster.companyId = :companyId`;

    let groupDetail = await sequelize.query(query, {
      replacements: {
        companyId,
        userId,
        groupMasterId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    return res.status(200).send({
      status: 200,
      data: groupDetail?.[0] || "",
    });
  } catch (error) {
    console.error("Error get groups:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createGroup = async (req, res) => {
  try {
    let data = req?.body;
    if (data?.userIds !== "") {
      data.userIds = data?.userIds?.split(",");
    } else {
      data.userIds = [];
    }

    if (!(data && data.name)) {
      return res.status(400).send({ error: "All input is required" });
    }

    if (req?.files?.icon?.length) {
      data.icon = req.files.icon[0].location;
    }

    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    let groupHistoryMasterAddDetail;

    // Check if a group with the same name already exists for the same company
    const existingGroup = await GroupMaster.findOne({
      where: {
        name: data.name,
        companyId: req?.user?.companyId,
      },
    });

    if (existingGroup) {
      return res.status(409).send({
        status: 409,
        error:
          "A group with this name already exists. Please choose a different name..",
      });
    }

    const newGroup = await GroupMaster.create(data);
    let groupHistoryMasterAdd;
    if (!data?.userIds?.length) {
      data?.userIds?.push(req?.user?.userId);
    }
    if (data?.userIds?.length) {
      if (!data?.userIds.includes(req?.user?.userId?.toString())) {
        data?.userIds.push(req?.user?.userId);
      }
      groupHistoryMasterAdd = await GroupMemberHistoryMaster.create({
        groupMasterId: newGroup?.groupMasterId,
        userMasterStatus: "add",
        companyId: req?.user?.companyId,
      });

      data.userIds = [...new Set(data.userIds)];

      for (const userId of data.userIds) {
        let memberData = {
          groupMasterId: newGroup?.groupMasterId,
          userId: userId,
          createdBy: req?.user?.userId,
          updatedBy: req?.user?.userId,
          companyId: req?.user?.companyId,
        };
        const newGroupMember = await GroupMember.create(memberData);

        await GroupMemberHistory.create({
          groupMemberHistoryMasterId:
            groupHistoryMasterAdd?.groupMemberHistoryMasterId,
          userId: userId,
          groupMasterId: newGroup?.groupMasterId,
          userStatus: "add",
          companyId: req?.user?.companyId,
        });
      }

      if (groupHistoryMasterAdd) {
        groupHistoryMasterAddDetail = await GroupMemberHistoryMaster.findOne({
          where: {
            groupMasterId: newGroup?.groupMasterId,
            groupMemberHistoryMasterId:
              groupHistoryMasterAdd?.groupMemberHistoryMasterId,
          },
          include: [
            {
              model: User,
              as: "senderDetail",
              attributes: ["userId", "firstName", "lastName", "profileImage"],
            },
            {
              model: GroupMemberHistory,
              as: "groupMemberStatusHistories",
              attributes: ["userId"],
              include: [
                {
                  model: User,
                  as: "memberDetail",
                  attributes: [
                    "userId",
                    "firstName",
                    "lastName",
                    "profileImage",
                  ],
                },
              ],
            },
          ],
        });
      }
    }

    return res.status(200).send({
      status: 200,
      data: newGroup,
      groupHistoryMasterAdd: groupHistoryMasterAddDetail,
    });
  } catch (error) {
    console.error("Error creating group:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateGroup = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    let data = req?.body;

    data.userIds = data?.userIds?.split(",");

    if (!data) {
      return res.status(400).send({ error: "All input is required" });
    }

    let group = await GroupMaster.findByPk(groupMasterId);

    let groupHistoryMasterAdd;
    let groupHistoryMasterRemove;

    if (group === null) {
      return res.status(404).send({
        status: 404,
        error: "Group not found",
      });
    } else {
      if (req?.files?.icon?.length) {
        data.icon = req.files.icon[0].location;
      }
      data.updatedBy = req?.user?.userId;

      const updated = await GroupMaster.update(data, {
        where: { groupMasterId: groupMasterId },
      }).then(() => {
        return GroupMaster.findByPk(groupMasterId);
      });

      if (data?.userIds?.length) {
        const memberDetails = await GroupMember.findAll({
          where: { groupMasterId: groupMasterId, status: true },
        });
        const itemsData = memberDetails.map((item) => item.dataValues);

        const existingMemberIds = itemsData.map((item) => item.userId);

        const itemsToDelete = existingMemberIds.filter(
          (oldItem) => !data?.userIds.includes(oldItem?.toString())
        );
        const itemsToCreate = data?.userIds.filter(
          (newItem) => !existingMemberIds.includes(parseInt(newItem))
        );

        if (itemsToDelete.length) {
          groupHistoryMasterRemove = await GroupMemberHistoryMaster.create({
            groupMasterId: groupMasterId,
            userMasterStatus: "delete",
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
            companyId: req?.user?.companyId,
          });
          for (const userId of itemsToDelete) {
            await GroupMember.update(
              { status: false, deleteTime: new Date() },
              {
                where: { groupMasterId: groupMasterId, userId: userId },
              }
            );
            await GroupMemberHistory.create({
              groupMemberHistoryMasterId:
                groupHistoryMasterRemove?.groupMemberHistoryMasterId,
              userId: userId,
              groupMasterId: groupMasterId,
              userStatus: "delete",
              companyId: req?.user?.companyId,
            });
          }
        }

        if (itemsToCreate?.length) {
          groupHistoryMasterAdd = await GroupMemberHistoryMaster.create({
            groupMasterId: groupMasterId,
            userMasterStatus: "add",
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
            companyId: req?.user?.companyId,
          });

          for (const userId of itemsToCreate) {
            await GroupMemberHistory.create({
              groupMemberHistoryMasterId:
                groupHistoryMasterAdd?.groupMemberHistoryMasterId,
              userId: userId,
              groupMasterId: groupMasterId,
              userStatus: "add",
              companyId: req?.user?.companyId,
            });

            let groupDetail = await GroupMember.findOne({
              where: {
                userId: userId,
                groupMasterId: groupMasterId,
                status: false,
              },
            });

            if (groupDetail) {
              groupDetail.status = true;
              groupDetail.leftChat = false;
              groupDetail.deleteTime = null;
              groupDetail.updatedBy = req?.user?.userId;

              await groupDetail.save();
            } else {
              let memberData = {
                groupMasterId: groupMasterId,
                userId: userId,
                createdBy: req?.user?.userId,
                updatedBy: req?.user?.userId,
                companyId: req?.user?.companyId,
              };
              const newGroupMember = await GroupMember.create(memberData);
            }
          }
        }
      }

      let groupHistoryMasterRemoveDetail;
      let groupHistoryMasterAddDetail;
      if (groupHistoryMasterRemove) {
        groupHistoryMasterRemoveDetail = await GroupMemberHistoryMaster.findOne(
          {
            where: {
              groupMasterId: groupMasterId,
              groupMemberHistoryMasterId:
                groupHistoryMasterRemove?.groupMemberHistoryMasterId,
            },
            include: [
              {
                model: User,
                as: "senderDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"],
              },
              {
                model: GroupMemberHistory,
                as: "groupMemberStatusHistories",
                attributes: ["userId"],
                include: [
                  {
                    model: User,
                    as: "memberDetail",
                    attributes: [
                      "userId",
                      "firstName",
                      "lastName",
                      "profileImage",
                    ],
                  },
                ],
              },
            ],
          }
        );
      }
      if (groupHistoryMasterAdd) {
        groupHistoryMasterAddDetail = await GroupMemberHistoryMaster.findOne({
          where: {
            groupMasterId: groupMasterId,
            groupMemberHistoryMasterId:
              groupHistoryMasterAdd?.groupMemberHistoryMasterId,
          },
          include: [
            {
              model: User,
              as: "senderDetail",
              attributes: ["userId", "firstName", "lastName", "profileImage"],
            },
            {
              model: GroupMemberHistory,
              as: "groupMemberStatusHistories",
              attributes: ["userId"],
              include: [
                {
                  model: User,
                  as: "memberDetail",
                  attributes: [
                    "userId",
                    "firstName",
                    "lastName",
                    "profileImage",
                  ],
                },
              ],
            },
          ],
        });
      }

      return res.status(200).send({
        status: 200,
        data: updated,
        groupHistoryMasterRemove: groupHistoryMasterRemoveDetail,
        groupHistoryMasterAdd: groupHistoryMasterAddDetail,
      });
    }
  } catch (error) {
    console.error("Error update group:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateGroupIcon = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    let group = await GroupMaster.findByPk(groupMasterId);

    if (group === null) {
      return res.status(404).send({
        status: 404,
        error: "Group not found",
      });
    } else {
      let data = req?.body;
      // If the request has a new 'name', check for duplicates
      if (data?.name) {
        const existingGroup = await GroupMaster.findOne({
          where: {
            name: data.name,
            companyId: req?.user?.companyId,
            groupMasterId: { [Op.ne]: groupMasterId }, // Exclude the current group from duplicate check
          },
        });

        if (existingGroup) {
          return res.status(400).send({
            status: 400,
            error:
              "A group with this name already exists. Please choose a different name.",
          });
        }
      }
      if (req?.files?.icon?.length) {
        data.icon = req.files.icon[0].location;
      }
      data.updatedBy = req?.user?.userId;

      const updated = await GroupMaster.update(data, {
        where: { groupMasterId: groupMasterId },
      }).then(() => {
        return GroupMaster.findByPk(groupMasterId);
      });

      const groupHistoryMasterCreate = await GroupMemberHistoryMaster.create({
        groupMasterId: groupMasterId,
        userMasterStatus: req?.files?.icon?.length
          ? "update-icon"
          : "update-name",
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: req?.user?.companyId,
        groupName: data?.name || "",
      });
      let groupHistoryMasterUpdateDetail;
      if (groupHistoryMasterCreate) {
        groupHistoryMasterUpdateDetail = await GroupMemberHistoryMaster.findOne(
          {
            where: {
              groupMasterId: groupMasterId,
              groupMemberHistoryMasterId:
                groupHistoryMasterCreate?.groupMemberHistoryMasterId,
            },
            include: [
              {
                model: User,
                as: "senderDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"],
              },
              {
                model: GroupMemberHistory,
                as: "groupMemberStatusHistories",
                attributes: ["userId"],
                include: [
                  {
                    model: User,
                    as: "memberDetail",
                    attributes: [
                      "userId",
                      "firstName",
                      "lastName",
                      "profileImage",
                    ],
                  },
                ],
              },
            ],
          }
        );
      }

      return res.status(200).send({
        status: 200,
        data: updated,
        groupHistoryMasterUpdateDetail: groupHistoryMasterUpdateDetail,
      });
    }
  } catch (error) {
    console.error("Error update group icon:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.removeGroupIcon = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    let group = await GroupMaster.findByPk(groupMasterId);

    if (group === null) {
      return res.status(404).send({
        status: 404,
        error: "Group not found",
      });
    } else {
      let data = req?.body;
      data.icon = "";
      data.updatedBy = req?.user?.userId;

      const updated = await GroupMaster.update(data, {
        where: { groupMasterId: groupMasterId },
      }).then(() => {
        return GroupMaster.findByPk(groupMasterId);
      });

      const groupHistoryMasterCreate = await GroupMemberHistoryMaster.create({
        groupMasterId: groupMasterId,
        userMasterStatus: "update-icon",
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: req?.user?.companyId,
      });
      let groupHistoryMasterUpdateDetail;
      if (groupHistoryMasterCreate) {
        groupHistoryMasterUpdateDetail = await GroupMemberHistoryMaster.findOne(
          {
            where: {
              groupMasterId: groupMasterId,
              groupMemberHistoryMasterId:
                groupHistoryMasterCreate?.groupMemberHistoryMasterId,
            },
            include: [
              {
                model: User,
                as: "senderDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"],
              },
              {
                model: GroupMemberHistory,
                as: "groupMemberStatusHistories",
                attributes: ["userId"],
                include: [
                  {
                    model: User,
                    as: "memberDetail",
                    attributes: [
                      "userId",
                      "firstName",
                      "lastName",
                      "profileImage",
                    ],
                  },
                ],
              },
            ],
          }
        );
      }

      return res.status(200).send({
        status: 200,
        data: updated,
        groupHistoryMasterUpdateDetail: groupHistoryMasterUpdateDetail,
      });
    }
  } catch (error) {
    console.error("Error remove group icon:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateChatMembers = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    let data = req?.body;

    if (!data) {
      return res.status(400).send({ error: "Enter required data." });
    }
    let group = await GroupMaster.findByPk(groupMasterId);

    let groupHistoryMasterAdd;
    let groupHistoryMasterRemove;

    if (data?.createMembers?.length) {
      groupHistoryMasterAdd = await GroupMemberHistoryMaster.create({
        groupMasterId: groupMasterId,
        userMasterStatus: "add",
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: req?.user?.companyId,
      });

      for (const userId of data?.createMembers) {
        await GroupMemberHistory.create({
          groupMemberHistoryMasterId:
            groupHistoryMasterAdd?.groupMemberHistoryMasterId,
          userId: userId,
          groupMasterId: groupMasterId,
          userStatus: "add",
          companyId: req?.user?.companyId,
        });

        let groupDetail = await GroupMember.findOne({
          where: {
            userId: userId,
            groupMasterId: groupMasterId,
            status: false,
          },
        });

        if (groupDetail) {
          groupDetail.status = true;
          groupDetail.leftChat = false;
          groupDetail.deleteTime = null;
          groupDetail.updatedBy = req?.user?.userId;

          await groupDetail.save();
        } else {
          let memberData = {
            groupMasterId: groupMasterId,
            userId: userId,
            createdBy: req?.user?.userId,
            updatedBy: req?.user?.userId,
            companyId: req?.user?.companyId,
          };
          const newGroupMember = await GroupMember.create(memberData);
        }
      }
    }

    if (data?.deleteMembers?.length) {
      groupHistoryMasterRemove = await GroupMemberHistoryMaster.create({
        groupMasterId: groupMasterId,
        userMasterStatus: "delete",
        createdBy: req?.user?.userId,
        updatedBy: req?.user?.userId,
        companyId: req?.user?.companyId,
      });
      for (const userId of data?.deleteMembers) {
        await GroupMember.update(
          { status: false, deleteTime: new Date() },
          {
            where: { groupMasterId: groupMasterId, userId: userId },
          }
        );
        await GroupMemberHistory.create({
          groupMemberHistoryMasterId:
            groupHistoryMasterRemove?.groupMemberHistoryMasterId,
          userId: userId,
          groupMasterId: groupMasterId,
          userStatus: "delete",
          companyId: req?.user?.companyId,
        });

        //Remove Group From Archive List In User
        const UserData = await User.findOne({
          where: { userId },
        });
        let vArchivedGroup = UserData.vArchivedGroup
          ? UserData.vArchivedGroup.split(",")
          : [];
        vArchivedGroup = vArchivedGroup.filter((id) => id != groupMasterId);

        if (vArchivedGroup.length > 0) {
          await User.update(
            { vArchivedGroup: vArchivedGroup.join(",") },
            {
              where: {
                userId,
              },
            }
          );
        } else {
          await User.update(
            { vArchivedGroup: null },
            {
              where: {
                userId,
              },
            }
          );
        }
      }
    }
    let groupHistoryMasterRemoveDetail;
    let groupHistoryMasterAddDetail;
    if (groupHistoryMasterRemove) {
      groupHistoryMasterRemoveDetail = await GroupMemberHistoryMaster.findOne({
        where: {
          groupMasterId: groupMasterId,
          groupMemberHistoryMasterId:
            groupHistoryMasterRemove?.groupMemberHistoryMasterId,
        },
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["userId", "firstName", "lastName", "profileImage"],
          },
          {
            model: GroupMemberHistory,
            as: "groupMemberStatusHistories",
            attributes: ["userId"],
            include: [
              {
                model: User,
                as: "memberDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"],
              },
            ],
          },
        ],
      });
    }
    if (groupHistoryMasterAdd) {
      groupHistoryMasterAddDetail = await GroupMemberHistoryMaster.findOne({
        where: {
          groupMasterId: groupMasterId,
          groupMemberHistoryMasterId:
            groupHistoryMasterAdd?.groupMemberHistoryMasterId,
        },
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["userId", "firstName", "lastName", "profileImage"],
          },
          {
            model: GroupMemberHistory,
            as: "groupMemberStatusHistories",
            attributes: ["userId"],
            include: [
              {
                model: User,
                as: "memberDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"],
              },
            ],
          },
        ],
      });
      if (groupHistoryMasterAddDetail?.groupMemberStatusHistories?.length) {
        // Convert to a plain object to allow modifications
        groupHistoryMasterAddDetail = groupHistoryMasterAddDetail.toJSON();
        for (const history of groupHistoryMasterAddDetail.groupMemberStatusHistories) {
          if (history.memberDetail) {
            let groupMember = await GroupMember.findOne({
              where: {
                userId: history.memberDetail.userId,
                groupMasterId: groupMasterId,
              },
              attributes: ["createdAt"],
              raw: true, // Ensures we get plain JSON instead of a Sequelize instance
            });

            // Attach createdAt if groupMember exists
            history.memberDetail.createdAt = groupMember
              ? groupMember.createdAt
              : null;
          }
        }
      }
    }
    return res.status(200).send({
      status: 200,
      data: group,
      groupHistoryMasterRemove: groupHistoryMasterRemoveDetail,
      groupHistoryMasterAdd: groupHistoryMasterAddDetail,
    });
  } catch (error) {
    console.error("Error update group member:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteGroup = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    let group = await GroupMaster.findByPk(groupMasterId);

    if (group === null) {
      return res.status(404).send({
        status: 404,
        error: "Group not found",
      });
    }

    let query = {
      status: true,
      groupMasterId: groupMasterId,
      companyId: req?.user?.companyId,
    };

    const updatedGroup = await GroupMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: query,
      }
    ).then(() => {
      return GroupMaster.findByPk(groupMasterId);
    });

    // for notificaiton

    const groupMembers = await GroupMember.findAll({
      where: query,
      attributes: ["userId"],
    });

    const companyAdmin = await User.findOne({
      where: { isAdmin: true, companyId: req?.user?.companyId },
      attributes: ["userId"],
    });

    if (groupMembers?.length) {
      // Check if admin is already in group members
      const isAdminInGroup = groupMembers.some(
        (member) => member.dataValues.userId === companyAdmin?.userId
      );

      for (const userId of groupMembers) {
        const notificationObj = {};
        notificationObj.senderId = req?.user?.userId;
        notificationObj.receiverId = userId?.dataValues?.userId;
        notificationObj.link = "/chat";
        notificationObj.description = `The group ${group?.name} has been deleted.`;
        notificationObj.heading = "Group Deleted!";
        notificationObj.priorityId = 2;
        notificationObj.type = "chat";
        notificationObj.date = new Date();
        notificationObj.companyId = req?.user?.companyId;
        addNotification(notificationObj, req);
      }

      // Only send admin notification if admin is not already in group members
      if (req?.user?.userId !== companyAdmin?.userId && !isAdminInGroup) {
        const adminNotificationObj = {
          senderId: req?.user?.userId,
          receiverId: companyAdmin?.userId,
          link: "/chat",
          description: `The group ${group?.name} has been deleted.`,
          heading: "Group Deleted!",
          priorityId: 2,
          type: "chat",
          date: new Date(),
          companyId: req?.user?.companyId,
        };
        addNotification(adminNotificationObj, req);
      }
    }
    const updatedMember = await GroupMember.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: query,
      }
    );

    //Remove Group From Archive List of user
    const UserData = await User.findAll({
      // where: { companyId: req?.user?.companyId },
      where: {
        vArchivedGroup: {
          [Op.or]: [
            { [Op.like]: `${groupMasterId},%` }, // groupMasterId at the start
            { [Op.like]: `%,${groupMasterId},%` }, // groupMasterId in the middle
            { [Op.like]: `%,${groupMasterId}` }, // groupMasterId at the end
            { [Op.eq]: `${groupMasterId}` }, // groupMasterId is the only value
          ],
        },
      },
    });

    for (const userObj of UserData) {
      let userDataObj = userObj.dataValues;
      // console.log("check data");
      let vArchivedGroup = userDataObj.vArchivedGroup
        ? userDataObj.vArchivedGroup.split(",")
        : [];
      vArchivedGroup = vArchivedGroup.filter((id) => id != groupMasterId);

      if (vArchivedGroup.length > 0) {
        await User.update(
          { vArchivedGroup: vArchivedGroup.join(",") },
          {
            where: {
              userId: userDataObj?.userId,
            },
          }
        );
      } else {
        await User.update(
          { vArchivedGroup: null },
          {
            where: {
              userId: userDataObj?.userId,
            },
          }
        );
      }
    }

    return res.status(200).json({ status: 200, data: updatedGroup });
  } catch (error) {
    console.error("Error delete group:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.leftGroupChat = async (req, res) => {
  const groupMasterId = req?.params?.id;
  try {
    const userId = req?.user?.userId;
    let group = await GroupMaster.findByPk(groupMasterId);

    let groupHistoryMasterRemove;

    if (group === null) {
      return res.status(404).send({
        status: 404,
        error: "Group not found",
      });
    } else {
      // if (data?.userIds?.length) {
      const memberDetail = await GroupMember.findOne({
        where: { groupMasterId: groupMasterId, userId: userId, status: true },
      });

      if (memberDetail) {
        groupHistoryMasterRemove = await GroupMemberHistoryMaster.create({
          groupMasterId: groupMasterId,
          userMasterStatus: "delete",
          createdBy: req?.user?.userId,
          updatedBy: req?.user?.userId,
          companyId: req?.user?.companyId,
        });
        await GroupMember.update(
          { status: false, deleteTime: new Date(), leftChat: true },
          {
            where: { groupMasterId: groupMasterId, userId: userId },
          }
        );
        await GroupMemberHistory.create({
          groupMemberHistoryMasterId:
            groupHistoryMasterRemove?.groupMemberHistoryMasterId,
          userId: userId,
          groupMasterId: groupMasterId,
          userStatus: "delete",
          companyId: req?.user?.companyId,
          isSelf: true,
        });
      }
      // }

      let groupHistoryMasterRemoveDetail;
      if (groupHistoryMasterRemove) {
        groupHistoryMasterRemoveDetail = await GroupMemberHistoryMaster.findOne(
          {
            where: {
              groupMasterId: groupMasterId,
              groupMemberHistoryMasterId:
                groupHistoryMasterRemove?.groupMemberHistoryMasterId,
            },
            include: [
              {
                model: User,
                as: "senderDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"],
              },
              {
                model: GroupMemberHistory,
                as: "groupMemberStatusHistories",
                attributes: ["userId", "isSelf"],
                include: [
                  {
                    model: User,
                    as: "memberDetail",
                    attributes: [
                      "userId",
                      "firstName",
                      "lastName",
                      "profileImage",
                    ],
                  },
                ],
              },
            ],
          }
        );
      }

      //Remove Group From Archive List In User
      const UserData = await User.findOne({
        where: { userId: req?.user?.userId },
      });
      let vArchivedGroup = UserData.vArchivedGroup
        ? UserData.vArchivedGroup.split(",")
        : [];
      vArchivedGroup = vArchivedGroup.filter((id) => id != groupMasterId);

      if (vArchivedGroup.length > 0) {
        await User.update(
          { vArchivedGroup: vArchivedGroup.join(",") },
          {
            where: {
              userId: req?.user?.userId,
            },
          }
        );
      } else {
        await User.update(
          { vArchivedGroup: null },
          {
            where: {
              userId: req?.user?.userId,
            },
          }
        );
      }

      return res.status(200).send({
        status: 200,
        data: group,
        groupHistoryMasterRemove: groupHistoryMasterRemoveDetail,
      });
    }
  } catch (error) {
    console.error("Error update group:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
