const { Op, Sequelize } = require("sequelize");
const { paginate } = require("../../common/pagination");
const {
  ChatMessage,
  User,
  GroupMember,
  ChatReactEmoji,
  GroupMemberHistoryMaster,
  GroupMemberHistory,
  GroupMessageStatus,
  GroupMaster,
  FavouriteChat,
  sequelize,
} = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

// module.exports.getChatMessagesByUser = async (req, res) => {
//   let userId = req.params.userId;
//   try {
//     let authUserId = req.user.userId;

//     const page = req.query.page;
//     const pageSize = req.query.pageSize;
//     const search = req?.query?.search;

//     let query = {
//       status: true,
//       companyId: req?.user?.companyId,
//     };

//     if (search) {
//       query["message"] = { [Op.like]: "%" + search + "%" };
//       query["type"] = "text";
//     }

//     query[Op.or] = [
//       {
//         [Op.and]: [
//           { isVisibleToReceiver: true },
//           { senderId: userId },
//           { receiverId: authUserId },
//         ],
//       },
//       {
//         [Op.and]: [
//           { isVisibleToSender: true },
//           { senderId: authUserId },
//           { receiverId: userId },
//         ],
//       },
//     ];

//     let includes = [
//       {
//         model: User,
//         as: "senderDetail",
//         attributes: ["firstName", "lastName", "profileImage"],
//       },
//       {
//         model: User,
//         as: "recevierDetail",
//         attributes: ["firstName", "lastName", "profileImage"],
//       },
//       {
//         model: ChatReactEmoji,
//         as: "reactions",
//         attributes: ["emoji"],
//         required: false,
//         include: [
//           {
//             model: User,
//             as: "senderDetail",
//             attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//           },
//         ],
//       },
//       {
//         model: ChatMessage,
//         as: "forwardedMessage",
//         include: [
//           {
//             model: User,
//             as: "senderDetail",
//             attributes: ["firstName", "lastName", "profileImage"],
//           },
//         ],
//       },
//     ];
//     let allMessages = await ChatMessage.findAndCountAll({
//       where: query,
//       ...paginate({ page, pageSize }),
//       include: includes,
//       order: [["createdAt", "DESC"]],
//       // logging: true,
//     });

//     const totalCount = allMessages?.count;

//     allMessages = [...allMessages?.rows].sort(
//       (a, b) => a.createdAt - b.createdAt
//     );

//     let result = [];
//     for (let msg of allMessages) {
//       let reactions = [];
//       msg = msg?.toJSON();
//       if (msg?.replyTo) {
//         let replyMessage = await ChatMessage.findOne({
//           where: {
//             uniqueId: msg?.replyTo,
//           },
//           include: [
//             {
//               model: User,
//               as: "senderDetail",
//               attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//             },
//           ],
//         });
//         msg["replyMessage"] = replyMessage;
//       }

//       msg?.reactions?.forEach((data) => {
//         const emoji = data.emoji;
//         const sender = data.senderDetail;

//         // Check if the emoji already exists in the reactions array
//         const existingReaction = reactions.find((item) => item.emoji === emoji);

//         if (existingReaction) {
//           // If the emoji already exists, update count and sender details
//           existingReaction.count++;
//           existingReaction.senders.push(sender);
//         } else {
//           // If the emoji does not exist, add it to the reactions array
//           reactions.push({ emoji: emoji, count: 1, senders: [sender] });
//         }
//       });
//       msg.reactions = reactions;
//       result.push(msg);
//     }

//     return res.status(200).json({
//       status: 200,
//       page: page,
//       pageSize: pageSize,
//       data: result,
//       count: totalCount,
//     });
//   } catch (error) {
//     console.log(error);
//     let newErr = addErrorHandling(req, error);
//     return res
//       .status(500)
//       .json({ status: 500, message: "Internal server error", error: error });
//   }
// };

module.exports.getChatMessagesByUser = async (req, res) => {
  try {
    let receiverId = parseInt(req.user.userId);
    let senderId = parseInt(req.params.userId);
    const search = req?.query?.search;
    const order = req?.query?.order;
    // Step 1: Sanitize the 'order' input
    const allowedOrders = ["ASC", "DESC"];
    const sortOrder = allowedOrders.includes(order?.toUpperCase()) ? order.toUpperCase() : "DESC";

    const page = req?.query?.page ? parseInt(req?.query?.page) : 1;
    const pageSize = req?.query?.pageSize ? parseInt(req?.query?.pageSize) : 10;
    const companyId = req?.user?.companyId;

    const offset = (page - 1) * pageSize;
    const isSearch = !!search;

    // Dynamically include the unread condition only for ASC
    let unreadCondition = "";
    if (sortOrder === "ASC") {
      unreadCondition = "AND ChatMessage.isRead = FALSE";
    }

    const query = `    
    SELECT 
    ChatMessage.*,
    
    JSON_OBJECT(
        'firstName', senderDetail.firstName,
        'lastName', senderDetail.lastName,
        'profileImage', senderDetail.profileImage
    ) AS senderDetail,

    JSON_OBJECT(
        'firstName', recevierDetail.firstName,
        'lastName', recevierDetail.lastName,
        'profileImage', recevierDetail.profileImage
    ) AS recevierDetail,

     IFNULL(
		(SELECT JSON_ARRAYAGG(
			JSON_OBJECT(
				'count', reaction_counts.count,
				'emoji', reaction_counts.emoji,
				'senders', reaction_counts.senders
			)
		) 
		FROM (
			SELECT 
				reactions.emoji,
				COUNT(reactions.emoji) AS count,
				JSON_ARRAYAGG(
					JSON_OBJECT(
						'userId', reactionSender.userId,
						'firstName', reactionSender.firstName,
						'lastName', reactionSender.lastName,
						'profileImage', reactionSender.profileImage
					)
				) AS senders
			FROM ChatReactEmojis AS reactions
			LEFT JOIN Users AS reactionSender 
				ON reactions.senderId = reactionSender.userId
			WHERE reactions.uniqueId = ChatMessage.uniqueId
			GROUP BY reactions.emoji
		) AS reaction_counts)
	, JSON_ARRAY()) AS reactions,
IFNULL(
    (SELECT JSON_OBJECT(
        'chatId', forwardedMessage.chatId,
        'companyId', forwardedMessage.companyId,
        'senderId', forwardedMessage.senderId,
        'receiverId', forwardedMessage.receiverId,
        'groupMasterId', forwardedMessage.groupMasterId,
        'groupMemberId', forwardedMessage.groupMemberId,
        'groupMemberHistoryMasterId', forwardedMessage.groupMemberHistoryMasterId,
        'uniqueId', forwardedMessage.uniqueId,
        'replyTo', forwardedMessage.replyTo,
        'contentType', forwardedMessage.contentType,
        'fileName', forwardedMessage.fileName,
        'type', forwardedMessage.type,
        'message', forwardedMessage.message,
        'isReactMessage', forwardedMessage.isReactMessage,
        'isEdited', forwardedMessage.isEdited,
        'isMessage', forwardedMessage.isMessage,
        'isSend', forwardedMessage.isSend,
        'isDeliver', forwardedMessage.isDeliver,
        'isRead', forwardedMessage.isRead,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(forwardedMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isVisibleToSender', forwardedMessage.isVisibleToSender,
        'isVisibleToReceiver', forwardedMessage.isVisibleToReceiver,
        'status', forwardedMessage.status,
        'videoRecordingDuration', forwardedMessage.videoRecordingDuration,
        'createdBy', forwardedMessage.createdBy,
        'updatedBy', forwardedMessage.updatedBy,
        'isOnlyEmojiFlag', forwardedMessage.isOnlyEmojiFlag,
        'iForwardMessageId', forwardedMessage.iForwardMessageId,
        'createdAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'updatedAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'senderDetail', JSON_OBJECT(
            'userId', forwardedSender.userId,
            'firstName', forwardedSender.firstName,
            'lastName', forwardedSender.lastName,
            'profileImage', forwardedSender.profileImage
        )
    )
    FROM 
    ChatMessages AS forwardedMessage
    LEFT JOIN Users AS forwardedSender ON forwardedMessage.senderId = forwardedSender.userId
    WHERE ChatMessage.iForwardMessageId = forwardedMessage.chatId),
    NULL) AS forwardedMessage,

    (SELECT JSON_OBJECT(
        'chatId', replyMessage.chatId,
        'companyId', replyMessage.companyId,
        'senderId', replyMessage.senderId,
        'receiverId', replyMessage.receiverId,
        'groupMasterId', replyMessage.groupMasterId,
        'groupMemberId', replyMessage.groupMemberId,
        'groupMemberHistoryMasterId', replyMessage.groupMemberHistoryMasterId,
        'uniqueId', replyMessage.uniqueId,
        'replyTo', replyMessage.replyTo,
        'contentType', replyMessage.contentType,
        'fileName', replyMessage.fileName,
        'type', replyMessage.type,
        'message', replyMessage.message,
        'isReactMessage', replyMessage.isReactMessage,
        'isEdited', replyMessage.isEdited,
        'isMessage', replyMessage.isMessage,
        'isSend', replyMessage.isSend,
        'isDeliver', replyMessage.isDeliver,
        'isRead', replyMessage.isRead,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(replyMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isVisibleToSender', replyMessage.isVisibleToSender,
        'isVisibleToReceiver', replyMessage.isVisibleToReceiver,
        'status', replyMessage.status,
        'videoRecordingDuration', replyMessage.videoRecordingDuration,
        'createdBy', replyMessage.createdBy,
        'updatedBy', replyMessage.updatedBy,
        'isOnlyEmojiFlag', replyMessage.isOnlyEmojiFlag,
        'iForwardMessageId', replyMessage.iForwardMessageId,
        'createdAt', DATE_FORMAT(CONVERT_TZ(replyMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'updatedAt', DATE_FORMAT(CONVERT_TZ(replyMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'senderDetail', JSON_OBJECT(
            'userId', replySender.userId,
            'firstName', replySender.firstName,
            'lastName', replySender.lastName,
            'profileImage', replySender.profileImage
        )
    )
    FROM ChatMessages AS replyMessage
    LEFT JOIN Users AS replySender ON replyMessage.senderId = replySender.userId
    WHERE replyMessage.uniqueId = ChatMessage.replyTo
    ) AS replyMessage
FROM (
    SELECT 
        ChatMessage.chatId,
        ChatMessage.companyId,
        ChatMessage.senderId,
        ChatMessage.receiverId,
        ChatMessage.groupMasterId,
        ChatMessage.groupMemberId,
        ChatMessage.groupMemberHistoryMasterId,
        ChatMessage.uniqueId,
        ChatMessage.replyTo,
        ChatMessage.contentType,
        ChatMessage.fileName,
        ChatMessage.type,
        ChatMessage.message,
        ChatMessage.isReactMessage,
        ChatMessage.isEdited,
        ChatMessage.isMessage,
        ChatMessage.isSend,
        ChatMessage.isDeliver,
        ChatMessage.isRead,
        DATE_FORMAT(CONVERT_TZ(ChatMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS messageReadDate,
        ChatMessage.isVisibleToSender,
        ChatMessage.isVisibleToReceiver,
        ChatMessage.status,
        ChatMessage.videoRecordingDuration,
        ChatMessage.createdBy,
        ChatMessage.updatedBy,
        ChatMessage.isOnlyEmojiFlag,
        ChatMessage.iForwardMessageId,        
        DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
        DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt
    FROM ChatMessages AS ChatMessage
    WHERE 
        (
            (ChatMessage.isVisibleToReceiver = TRUE AND ChatMessage.senderId = :senderId AND ChatMessage.receiverId = :receiverId) 
            OR 
            (ChatMessage.isVisibleToSender = TRUE AND ChatMessage.senderId = :receiverId AND ChatMessage.receiverId = :senderId)
        )
        AND ChatMessage.status = TRUE
        AND ChatMessage.companyId = :companyId
        AND (
            :search = '' 
            OR (ChatMessage.type = 'text' AND ChatMessage.message LIKE CONCAT('%', :search, '%'))
        )
        ${unreadCondition}
    ORDER BY ChatMessage.chatId ${sortOrder}
    ${!isSearch ? "LIMIT :offset, :pageSize" : ""}
) AS ChatMessage
LEFT JOIN Users AS senderDetail ON ChatMessage.senderId = senderDetail.userId
LEFT JOIN Users AS recevierDetail ON ChatMessage.receiverId = recevierDetail.userId
ORDER BY ChatMessage.chatId ASC`;

    let result = await sequelize.query(query, {
      replacements: {
        companyId,
        senderId,
        receiverId,
        pageSize,
        offset: offset ?? 0,
        search: search ?? "", // Ensure search is always provided
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    const countQuery = `SELECT 
    COUNT(ChatMessage.chatId) as count
FROM (
    SELECT 
        ChatMessage.chatId,
        ChatMessage.companyId,
        ChatMessage.senderId,
        ChatMessage.receiverId,
        ChatMessage.isVisibleToSender,
        ChatMessage.isVisibleToReceiver,
        ChatMessage.status,
        ChatMessage.createdAt
    FROM ChatMessages AS ChatMessage
    WHERE 
        (
            (ChatMessage.isVisibleToReceiver = TRUE AND ChatMessage.senderId = :senderId AND ChatMessage.receiverId = :receiverId) 
            OR 
            (ChatMessage.isVisibleToSender = TRUE AND ChatMessage.senderId = :receiverId AND ChatMessage.receiverId = :senderId)
        )
        AND ChatMessage.status = TRUE
        AND ChatMessage.companyId = :companyId
        AND (
            :search = '' 
            OR (ChatMessage.type = 'text' AND ChatMessage.message LIKE CONCAT('%', :search, '%'))
        )
    ORDER BY ChatMessage.createdAt DESC
) AS ChatMessage
ORDER BY ChatMessage.createdAt DESC`;

    let totalCount = await sequelize.query(countQuery, {
      replacements: {
        companyId,
        senderId,
        receiverId,
        pageSize,
        offset: offset ?? 0,
        search: search ?? "", // Ensure search is always provided
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: result,
      count: totalCount?.[0]?.count || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

// module.exports.getReplyChatMessagesByUser = async (req, res) => {
//   let userId = req.params.userId;
//   try {
//     let authUserId = req.user.userId;

//     let replyMessageCreatedAt = req?.query?.replyMessageCreatedAt;
//     let messageCreatedAt = req?.query?.messageCreatedAt;

//     let query = {
//       status: true,
//       createdAt: { [Op.between]: [replyMessageCreatedAt, messageCreatedAt] },
//       companyId: req?.user?.companyId,
//     };

//     // query[Op.or] = [
//     //   { [Op.and]: [{ senderId: userId }, { receiverId: authUserId }] },
//     //   { [Op.and]: [{ senderId: authUserId }, { receiverId: userId }] },
//     // ];

//     query[Op.or] = [
//       {
//         [Op.and]: [
//           { isVisibleToReceiver: true },
//           { senderId: userId },
//           { receiverId: authUserId },
//         ],
//       },
//       {
//         [Op.and]: [
//           { isVisibleToSender: true },
//           { senderId: authUserId },
//           { receiverId: userId },
//         ],
//       },
//     ];

//     let includes = [
//       {
//         model: User,
//         as: "senderDetail",
//         attributes: ["firstName", "lastName", "profileImage"],
//       },
//       {
//         model: User,
//         as: "recevierDetail",
//         attributes: ["firstName", "lastName", "profileImage"],
//       },
//       {
//         model: ChatReactEmoji,
//         as: "reactions",
//         attributes: ["emoji"],
//         required: false,
//         include: [
//           {
//             model: User,
//             as: "senderDetail",
//             attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//           },
//         ],
//       },
//     ];
//     let allMessages = await ChatMessage.findAll({
//       where: query,

//       include: includes,
//       order: [["createdAt", "DESC"]],
//     });

//     allMessages = [...allMessages].sort((a, b) => a.createdAt - b.createdAt);

//     let result = [];
//     for (let msg of allMessages) {
//       let reactions = [];
//       msg = msg?.toJSON();
//       if (msg?.replyTo) {
//         let replyMessage = await ChatMessage.findOne({
//           where: {
//             uniqueId: msg?.replyTo,
//           },
//           include: [
//             {
//               model: User,
//               as: "senderDetail",
//               attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//             },
//           ],
//         });
//         msg["replyMessage"] = replyMessage;
//       }

//       msg?.reactions?.forEach((data) => {
//         const emoji = data.emoji;
//         const sender = data.senderDetail;

//         // Check if the emoji already exists in the reactions array
//         const existingReaction = reactions.find((item) => item.emoji === emoji);

//         if (existingReaction) {
//           // If the emoji already exists, update count and sender details
//           existingReaction.count++;
//           existingReaction.senders.push(sender);
//         } else {
//           // If the emoji does not exist, add it to the reactions array
//           reactions.push({ emoji: emoji, count: 1, senders: [sender] });
//         }
//       });
//       msg.reactions = reactions;
//       result.push(msg);
//     }

//     return res.status(200).json({
//       status: 200,

//       data: result,
//     });
//   } catch (error) {
//     console.log(error);
//     let newErr = addErrorHandling(req, error);
//     return res
//       .status(500)
//       .json({ status: 500, message: "Internal server error", error: error });
//   }
// };

module.exports.getReplyChatMessagesByUser = async (req, res) => {
  let senderId = parseInt(req?.params?.userId);
  try {
    let receiverId = parseInt(req?.user?.userId);
    let companyId = req?.user?.companyId;

    let replyMessageCreatedAt = req?.query?.replyMessageCreatedAt;
    let messageCreatedAt = req?.query?.messageCreatedAt;

    let query = `SELECT 
    ChatMessage.chatId, 
    ChatMessage.companyId, 
    ChatMessage.senderId, 
    ChatMessage.receiverId, 
    ChatMessage.groupMasterId, 
    ChatMessage.groupMemberId, 
    ChatMessage.groupMemberHistoryMasterId, 
    ChatMessage.uniqueId, 
    ChatMessage.replyTo, 
    ChatMessage.contentType, 
    ChatMessage.fileName, 
    ChatMessage.type, 
    ChatMessage.message, 
    ChatMessage.isReactMessage, 
    ChatMessage.isEdited, 
    ChatMessage.isMessage, 
    ChatMessage.isSend, 
    ChatMessage.isDeliver, 
    ChatMessage.isRead, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS messageReadDate,
    ChatMessage.isVisibleToSender, 
    ChatMessage.isVisibleToReceiver, 
    ChatMessage.status, 
    ChatMessage.videoRecordingDuration, 
    ChatMessage.createdBy, 
    ChatMessage.updatedBy, 
    ChatMessage.isOnlyEmojiFlag, 
    ChatMessage.iForwardMessageId, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt,

    -- Sender Details as JSON
    JSON_OBJECT(
        'firstName', senderDetail.firstName,
        'lastName', senderDetail.lastName,
        'profileImage', senderDetail.profileImage
    ) AS senderDetail, 

    -- Receiver Details as JSON
    JSON_OBJECT(
        'firstName', receiverDetail.firstName,
        'lastName', receiverDetail.lastName,
        'profileImage', receiverDetail.profileImage
    ) AS recevierDetail, 

    -- Reactions as JSON
    IFNULL(
		(SELECT JSON_ARRAYAGG(
			JSON_OBJECT(
				'count', reaction_counts.count,
				'emoji', reaction_counts.emoji,
				'senders', reaction_counts.senders
			)
		) 
		FROM (
			SELECT 
				reactions.emoji,
				COUNT(reactions.emoji) AS count,
				JSON_ARRAYAGG(
					JSON_OBJECT(
						'userId', reactionSender.userId,
						'firstName', reactionSender.firstName,
						'lastName', reactionSender.lastName,
						'profileImage', reactionSender.profileImage
					)
				) AS senders
			FROM ChatReactEmojis AS reactions
			LEFT JOIN Users AS reactionSender 
				ON reactions.senderId = reactionSender.userId
			WHERE reactions.uniqueId = ChatMessage.uniqueId
			GROUP BY reactions.emoji
		) AS reaction_counts)
	, JSON_ARRAY()) AS reactions,    

  (SELECT JSON_OBJECT(
        'chatId', forwardedMessage.chatId,
        'companyId', forwardedMessage.companyId,
        'senderId', forwardedMessage.senderId,
        'receiverId', forwardedMessage.receiverId,
        'groupMasterId', forwardedMessage.groupMasterId,
        'groupMemberId', forwardedMessage.groupMemberId,
        'groupMemberHistoryMasterId', forwardedMessage.groupMemberHistoryMasterId,
        'uniqueId', forwardedMessage.uniqueId,
        'replyTo', forwardedMessage.replyTo,
        'contentType', forwardedMessage.contentType,
        'fileName', forwardedMessage.fileName,
        'type', forwardedMessage.type,
        'message', forwardedMessage.message,
        'isReactMessage', forwardedMessage.isReactMessage,
        'isEdited', forwardedMessage.isEdited,
        'isMessage', forwardedMessage.isMessage,
        'isSend', forwardedMessage.isSend,
        'isDeliver', forwardedMessage.isDeliver,
        'isRead', forwardedMessage.isRead,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(forwardedMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isVisibleToSender', forwardedMessage.isVisibleToSender,
        'isVisibleToReceiver', forwardedMessage.isVisibleToReceiver,
        'status', forwardedMessage.status,
        'videoRecordingDuration', forwardedMessage.videoRecordingDuration,
        'createdBy', forwardedMessage.createdBy,
        'updatedBy', forwardedMessage.updatedBy,
        'isOnlyEmojiFlag', forwardedMessage.isOnlyEmojiFlag,
        'iForwardMessageId', forwardedMessage.iForwardMessageId,
        'createdAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'updatedAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'senderDetail', JSON_OBJECT(
            'userId', forwardedSender.userId,
            'firstName', forwardedSender.firstName,
            'lastName', forwardedSender.lastName,
            'profileImage', forwardedSender.profileImage
        )
    )
    FROM 
    ChatMessages AS forwardedMessage
    LEFT JOIN Users AS forwardedSender ON forwardedMessage.senderId = forwardedSender.userId
    WHERE ChatMessage.iForwardMessageId = forwardedMessage.chatId) AS forwardedMessage,

    -- Replied Message as JSON
    (
        SELECT JSON_OBJECT(
            'chatId', repliedMessage.chatId, 
            'companyId', repliedMessage.companyId, 
            'senderId', repliedMessage.senderId, 
            'receiverId', repliedMessage.receiverId, 
            'groupMasterId', repliedMessage.groupMasterId, 
            'groupMemberId', repliedMessage.groupMemberId, 
            'groupMemberHistoryMasterId', repliedMessage.groupMemberHistoryMasterId, 
            'uniqueId', repliedMessage.uniqueId, 
            'replyTo', repliedMessage.replyTo, 
            'contentType', repliedMessage.contentType, 
            'fileName', repliedMessage.fileName, 
            'type', repliedMessage.type, 
            'message', repliedMessage.message, 
            'isReactMessage', repliedMessage.isReactMessage, 
            'isEdited', repliedMessage.isEdited, 
            'isMessage', repliedMessage.isMessage, 
            'isSend', repliedMessage.isSend, 
            'isDeliver', repliedMessage.isDeliver, 
            'isRead', repliedMessage.isRead, 
            'messageReadDate', repliedMessage.messageReadDate, 
            'isVisibleToSender', repliedMessage.isVisibleToSender, 
            'isVisibleToReceiver', repliedMessage.isVisibleToReceiver, 
            'status', repliedMessage.status, 
            'videoRecordingDuration', repliedMessage.videoRecordingDuration, 
            'createdBy', repliedMessage.createdBy, 
            'updatedBy', repliedMessage.updatedBy, 
            'isOnlyEmojiFlag', repliedMessage.isOnlyEmojiFlag, 
            'iForwardMessageId', repliedMessage.iForwardMessageId, 
            'createdAt', DATE_FORMAT(CONVERT_TZ(repliedMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
            'updatedAt', DATE_FORMAT(CONVERT_TZ(repliedMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
            'senderDetail', JSON_OBJECT(
                'userId', senderDetail.userId, 
                'firstName', senderDetail.firstName,
                'lastName', senderDetail.lastName,
                'profileImage', senderDetail.profileImage
            )
        ) 
        FROM ChatMessages AS repliedMessage 
        LEFT OUTER JOIN Users AS senderDetail 
            ON repliedMessage.senderId = senderDetail.userId 
        WHERE repliedMessage.uniqueId = ChatMessage.replyTo
    ) AS replyMessage

FROM ChatMessages AS ChatMessage 

-- Joins
LEFT OUTER JOIN Users AS senderDetail 
    ON ChatMessage.senderId = senderDetail.userId 

LEFT OUTER JOIN Users AS receiverDetail 
    ON ChatMessage.receiverId = receiverDetail.userId 

WHERE 
    (
      (ChatMessage.isVisibleToReceiver = TRUE AND ChatMessage.senderId = :senderId AND ChatMessage.receiverId = :receiverId) 
      OR 
      (ChatMessage.isVisibleToSender = TRUE AND ChatMessage.senderId = :receiverId AND ChatMessage.receiverId = :senderId)
    ) 
    AND ChatMessage.status = TRUE 
    AND (
      :messageCreatedAt = '' OR
      (ChatMessage.createdAt BETWEEN :replyMessageCreatedAt AND :messageCreatedAt)
    ) 
    AND ChatMessage.companyId = :companyId 

ORDER BY ChatMessage.createdAt DESC`;

    let result = await sequelize.query(query, {
      replacements: {
        companyId,
        replyMessageCreatedAt,
        messageCreatedAt: messageCreatedAt ?? "",
        senderId,
        receiverId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
      // logging: console.log,
    });

    return res.status(200).json({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

// module.exports.getGroupChatMessagesByUser = async (req, res) => {
//   let groupMasterId = req.params.groupMasterId;
//   try {
//     let authUserId = req.user.userId;

//     const page = req.query.page;
//     const pageSize = req.query.pageSize;
//     const search = req?.query?.search;

//     let query = {
//       status: true,
//       groupMasterId: groupMasterId,
//       companyId: req?.user?.companyId,
//     };

//     if (search) {
//       query["message"] = { [Op.like]: "%" + search + "%" };
//       query["type"] = "text";
//     }

//     // const groupMember = await GroupMember.findOne({
//     //   where: {
//     //     userId: authUserId,
//     //     groupMasterId: groupMasterId,
//     //     status: false,
//     //   },
//     // });

//     const groupMemberId = await GroupMember.findOne({
//       where: {
//         userId: authUserId,
//         groupMasterId: groupMasterId,
//       },
//       attributes: ["groupMemberId"],
//     });

//     // if (groupMember) {
//     //   query["createdAt"] = { [Op.lt]: groupMember?.deleteTime };
//     // }

//     // console.log("query : ", query);
//     let includes = [
//       {
//         model: User,
//         as: "senderDetail",
//         attributes: ["firstName", "lastName", "profileImage"],
//       },
//       {
//         model: GroupMaster,
//         as: "groupMasterDetail",
//         attributes: ["groupMasterId", "name", "status"],
//       },
//       {
//         model: ChatReactEmoji,
//         as: "reactions",
//         attributes: ["emoji"],
//         required: false,
//         include: [
//           {
//             model: User,
//             as: "senderDetail",
//             attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//           },
//         ],
//       },
//       {
//         model: GroupMemberHistoryMaster,
//         as: "groupMemberHistory",
//         attributes: [
//           "groupMemberHistoryMasterId",
//           "userMasterStatus",
//           "groupName",
//         ],
//         required: false,
//         include: [
//           {
//             model: GroupMemberHistory,
//             as: "groupMemberStatusHistories",
//             attributes: ["userId", "isSelf"], // Adjust attributes as per your User model
//             include: [
//               {
//                 model: User,
//                 as: "memberDetail",
//                 attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//               },
//             ],
//           },
//         ],
//       },
//       {
//         model: GroupMessageStatus,
//         as: "groupMessageStatus",
//         attributes: ["groupMemberId", "chatId", "messageReadDate", "isRead"],
//         where: {
//           isRead: true,
//         },
//         required: false,
//         include: [
//           {
//             model: GroupMember,
//             as: "groupMember",
//             attributes: ["userId", "groupMemberId"], // Adjust attributes as per your User model
//             include: [
//               {
//                 model: User,
//                 as: "memberDetail",
//                 attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//               },
//             ],
//           },
//         ],
//       },
//       {
//         model: ChatMessage,
//         as: "forwardedMessage",
//         include: [
//           {
//             model: User,
//             as: "senderDetail",
//             attributes: ["firstName", "lastName", "profileImage"],
//           },
//         ],
//       },
//     ];

//     const groupMembersCount = await GroupMember.count({
//       where: {
//         groupMasterId: groupMasterId,
//       },
//     });

//     if (groupMembersCount > 1) {
//       includes.push({
//         model: GroupMessageStatus,
//         as: "groupMessageVisibleStatus",
//         attributes: ["groupMemberId", "chatId", "messageReadDate", "isRead"],
//         where: {
//           [Op.or]: [
//             {
//               groupMemberId: groupMemberId?.dataValues?.groupMemberId,
//               isVisible: true,
//             },
//             Sequelize.literal(
//               `ChatMessage.groupMemberId = ${groupMemberId?.dataValues?.groupMemberId} and ChatMessage.isVisibleToSender = 1`
//             ),
//           ],
//         },
//         // required: false, // Makes the inclusion optional
//       });
//     }
//     let allMessages = await ChatMessage.findAndCountAll({
//       where: query,
//       ...paginate({ page, pageSize }),
//       include: includes,
//       order: [["createdAt", "DESC"]],
//       // logging: true,
//     });

//     const totalCount = allMessages?.count;

//     allMessages = [...allMessages?.rows].sort(
//       (a, b) => a.createdAt - b.createdAt
//     );

//     let result = [];
//     for (let msg of allMessages) {
//       let reactions = [];
//       msg = msg?.toJSON();
//       if (msg?.replyTo) {
//         let replyMessage = await ChatMessage.findOne({
//           where: {
//             uniqueId: msg?.replyTo,
//           },
//           include: [
//             {
//               model: User,
//               as: "senderDetail",
//               attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//             },
//           ],
//         });
//         msg["replyMessage"] = replyMessage;
//       }

//       msg?.reactions?.forEach((data) => {
//         const emoji = data.emoji;
//         const sender = data.senderDetail;

//         // Check if the emoji already exists in the reactions array
//         const existingReaction = reactions.find((item) => item.emoji === emoji);

//         if (existingReaction) {
//           // If the emoji already exists, update count and sender details
//           existingReaction.count++;
//           existingReaction.senders.push(sender);
//         } else {
//           // If the emoji does not exist, add it to the reactions array
//           reactions.push({ emoji: emoji, count: 1, senders: [sender] });
//         }
//       });
//       msg.reactions = reactions;
//       result.push(msg);
//     }

//     return res.status(200).json({
//       status: 200,
//       page: page,
//       pageSize: pageSize,
//       data: result,
//       count: totalCount,
//     });
//   } catch (error) {
//     console.log(error);
//     let newErr = addErrorHandling(req, error);
//     return res
//       .status(500)
//       .json({ status: 500, message: "Internal server error", error: error });
//   }
// };

module.exports.getGroupChatMessagesByUser = async (req, res) => {
  let groupMasterId = req?.params?.groupMasterId ? parseInt(req?.params?.groupMasterId) : null;
  try {
    let userId = parseInt(req?.user?.userId);

    const page = req?.query?.page ? parseInt(req?.query?.page) : 1;
    const pageSize = req?.query?.pageSize ? parseInt(req?.query?.pageSize) : 10;
    const search = req?.query?.search;
    const companyId = req?.user?.companyId;
    const isSearch = !!search;

    const offset = (page - 1) * pageSize;

    const order = req?.query?.order;
    // Step 1: Sanitize the 'order' input
    const allowedOrders = ["ASC", "DESC"];
    const sortOrder = allowedOrders.includes(order?.toUpperCase()) ? order.toUpperCase() : "DESC";

    // Dynamically include the unread condition only for ASC
    let unreadCondition = "";
    if (sortOrder === "ASC") {
      unreadCondition = "AND ChatMessage.senderId != :userId AND groupMessageVisibleStatus.isRead = FALSE";
    }

    const query = `    
    SELECT 
    ChatMessage.*,    
    JSON_OBJECT(
        'firstName', senderDetail.firstName,
        'lastName', senderDetail.lastName,
        'profileImage', senderDetail.profileImage
    ) AS senderDetail,

	(
		SELECT JSON_OBJECT(
			'groupMasterId', groupMasterDetail.groupMasterId,
			'name', groupMasterDetail.name,
			'status', groupMasterDetail.status
		) FROM GroupMasters AS groupMasterDetail WHERE groupMasterDetail.groupMasterId = ChatMessage.groupMasterId
    ) AS groupMasterDetail,
    
    IFNULL(
		(SELECT JSON_ARRAYAGG(
			JSON_OBJECT(
				'count', reaction_counts.count,
				'emoji', reaction_counts.emoji,
				'senders', reaction_counts.senders
			)
		) 
		FROM (
			SELECT 
				reactions.emoji,
				COUNT(reactions.emoji) AS count,
				JSON_ARRAYAGG(
					JSON_OBJECT(
						'userId', reactionSender.userId,
						'firstName', reactionSender.firstName,
						'lastName', reactionSender.lastName,
						'profileImage', reactionSender.profileImage
					)
				) AS senders
			FROM ChatReactEmojis AS reactions
			LEFT JOIN Users AS reactionSender 
				ON reactions.senderId = reactionSender.userId
			WHERE reactions.uniqueId = ChatMessage.uniqueId
			GROUP BY reactions.emoji
		) AS reaction_counts)
	, JSON_ARRAY()) AS reactions,

    (
		SELECT 
			JSON_OBJECT(
				'groupMemberHistoryMasterId', groupMemberHistory.groupMemberHistoryMasterId,
                'userMasterStatus', groupMemberHistory.userMasterStatus,
				'groupName', groupMemberHistory.groupName,
				'groupMemberStatusHistories', (
				SELECT JSON_ARRAYAGG(
					JSON_OBJECT(
						'groupMemberHistoryId', groupMemberStatusHistories.groupMemberHistoryId,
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
		FROM GroupMemberHistoryMasters AS groupMemberHistory WHERE groupMemberHistory.groupMemberHistoryMasterId = ChatMessage.groupMemberHistoryMasterId
	) AS groupMemberHistory,
    
    (
		SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'groupMemberId', groupMessageStatus.groupMemberId,
        'chatId', groupMessageStatus.chatId,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(groupMessageStatus.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isRead', groupMessageStatus.isRead,
        'groupMember', (
			SELECT JSON_OBJECT(
					'userId', groupMessageStatusGroupMember.userId,
					'groupMemberId', groupMessageStatusGroupMember.groupMemberId,
					'memberDetail', JSON_OBJECT(
						'userId', groupMessageStatusMemberDetail.userId,
						'firstName', groupMessageStatusMemberDetail.firstName,
						'lastName', groupMessageStatusMemberDetail.lastName,
						'profileImage', groupMessageStatusMemberDetail.profileImage
					)
				) FROM GroupMembers AS groupMessageStatusGroupMember
            LEFT JOIN Users AS groupMessageStatusMemberDetail
            ON groupMessageStatusMemberDetail.userId = groupMessageStatusGroupMember.userId
            WHERE groupMessageStatusGroupMember.groupMemberId = groupMessageStatus.groupMemberId
		))
        ) FROM GroupMessageStatuses AS groupMessageStatus WHERE groupMessageStatus.isRead = true AND ChatMessage.chatId = groupMessageStatus.chatId
    ) AS groupMessageStatus,
    
    (SELECT 
		JSON_OBJECT(
			'chatId', forwardedMessage.chatId,
			'companyId', forwardedMessage.companyId,
			'senderId', forwardedMessage.senderId,
			'receiverId', forwardedMessage.receiverId,
			'groupMasterId', forwardedMessage.groupMasterId,
			'groupMemberId', forwardedMessage.groupMemberId,
			'groupMemberHistoryMasterId', forwardedMessage.groupMemberHistoryMasterId,
			'uniqueId', forwardedMessage.uniqueId,
			'replyTo', forwardedMessage.replyTo,
			'contentType', forwardedMessage.contentType,
			'fileName', forwardedMessage.fileName,
			'type', forwardedMessage.type,
			'message', forwardedMessage.message,
			'isReactMessage', forwardedMessage.isReactMessage,
			'isEdited', forwardedMessage.isEdited,
			'isMessage', forwardedMessage.isMessage,
			'isSend', forwardedMessage.isSend,
			'isDeliver', forwardedMessage.isDeliver,
			'isRead', forwardedMessage.isRead,
            'messageReadDate', DATE_FORMAT(CONVERT_TZ(forwardedMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
			'isVisibleToSender', forwardedMessage.isVisibleToSender,
			'isVisibleToReceiver', forwardedMessage.isVisibleToReceiver,
			'status', forwardedMessage.status,
			'videoRecordingDuration', forwardedMessage.videoRecordingDuration,        
			'createdBy', forwardedMessage.createdBy,
			'updatedBy', forwardedMessage.updatedBy,
			'isOnlyEmojiFlag', forwardedMessage.isOnlyEmojiFlag,
			'iForwardMessageId', forwardedMessage.iForwardMessageId,
			'createdAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
			'updatedAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
			'senderDetail', (
				SELECT JSON_OBJECT(
					'userId', forwardedMessageSenderDetail.userId,
					'firstName', forwardedMessageSenderDetail.firstName,
					'lastName', forwardedMessageSenderDetail.lastName,
					'profileImage', forwardedMessageSenderDetail.profileImage
				) FROM Users AS forwardedMessageSenderDetail WHERE forwardedMessageSenderDetail.userId = forwardedMessage.senderId
            )
		)
        FROM ChatMessages AS forwardedMessage WHERE ChatMessage.iForwardMessageId = forwardedMessage.chatId
    ) AS forwardedMessage,      
    
    (
        SELECT 
            JSON_OBJECT(
                'chatId', messages.chatId,
                'companyId', messages.companyId,
                'senderId', messages.senderId,
                'receiverId', messages.receiverId,
                'groupMasterId', messages.groupMasterId,
                'groupMemberId', messages.groupMemberId,
                'groupMemberHistoryMasterId', messages.groupMemberHistoryMasterId,
                'uniqueId', messages.uniqueId,
                'replyTo', messages.replyTo,
                'contentType', messages.contentType,
                'fileName', messages.fileName,
                'type', messages.type,
                'message', messages.message,
                'isReactMessage', messages.isReactMessage,
                'isEdited', messages.isEdited,
                'isMessage', messages.isMessage,
                'isSend', messages.isSend,
                'isDeliver', messages.isDeliver,
                'isRead', messages.isRead,
                'messageReadDate', DATE_FORMAT(CONVERT_TZ(messages.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
                'isVisibleToSender', messages.isVisibleToSender,
                'isVisibleToReceiver', messages.isVisibleToReceiver,
                'status', messages.status,
                'videoRecordingDuration', messages.videoRecordingDuration,
                'createdBy', messages.createdBy,
                'updatedBy', messages.updatedBy,
                'isOnlyEmojiFlag', messages.isOnlyEmojiFlag,
                'iForwardMessageId', messages.iForwardMessageId,
                'createdAt', DATE_FORMAT(CONVERT_TZ(messages.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
			    'updatedAt', DATE_FORMAT(CONVERT_TZ(messages.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
                'senderDetail', JSON_OBJECT(
                    'userId', replySenderDetail.userId,
                    'firstName', replySenderDetail.firstName,
                    'lastName', replySenderDetail.lastName,
                    'profileImage', replySenderDetail.profileImage
                )
            ) FROM ChatMessages AS messages 
        LEFT OUTER JOIN Users AS replySenderDetail ON messages.senderId = replySenderDetail.userId WHERE messages.uniqueId = ChatMessage.replyTo
    ) AS replyMessage
    
    
FROM 
(
SELECT 
    ChatMessage.chatId,
    ChatMessage.companyId,
    ChatMessage.senderId,
    ChatMessage.receiverId,
    ChatMessage.groupMasterId,
    ChatMessage.groupMemberId,
    ChatMessage.groupMemberHistoryMasterId,
    ChatMessage.uniqueId,
    ChatMessage.replyTo,
    ChatMessage.contentType,
    ChatMessage.fileName,
    ChatMessage.type,
    ChatMessage.message,
    ChatMessage.isReactMessage,
    ChatMessage.isEdited,
    ChatMessage.isMessage,
    ChatMessage.isSend,
    ChatMessage.isDeliver,
    ChatMessage.isRead,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS messageReadDate,
    ChatMessage.isVisibleToSender,
    ChatMessage.isVisibleToReceiver,
    ChatMessage.status,
    ChatMessage.videoRecordingDuration,
    ChatMessage.createdBy,
    ChatMessage.updatedBy,
    ChatMessage.isOnlyEmojiFlag,
    ChatMessage.iForwardMessageId,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt
    FROM 
    ChatMessages AS ChatMessage
    WHERE 
        ChatMessage.status = true AND ChatMessage.groupMasterId = :groupMasterId
        AND ChatMessage.companyId = :companyId
        
        AND (
            :search = '' 
            OR (ChatMessage.type = 'text' AND ChatMessage.message LIKE CONCAT('%', :search, '%'))
        )
        AND (
            SELECT chatId FROM GroupMessageStatuses AS groupMessageVisibleStatus WHERE (
                (
                    (groupMessageVisibleStatus.groupMemberId = (SELECT groupMemberId
        FROM GroupMembers
        WHERE userId = :userId
        AND groupMasterId = :groupMasterId
        LIMIT 1) AND groupMessageVisibleStatus.isVisible = true) 
                    OR ChatMessage.groupMemberId = (SELECT groupMemberId
        FROM GroupMembers
        WHERE userId = :userId
        AND groupMasterId = :groupMasterId
        LIMIT 1) and ChatMessage.isVisibleToSender = 1
                )
                AND groupMessageVisibleStatus.chatId = ChatMessage.chatId ${unreadCondition})
                LIMIT 1
        ) IS NOT NULL ORDER BY ChatMessage.chatId ${sortOrder} ${!isSearch ? "LIMIT :offset, :pageSize" : ""}
) 
AS ChatMessage LEFT JOIN Users AS senderDetail ON ChatMessage.senderId = senderDetail.userId ORDER BY ChatMessage.chatId ASC`;

    let result = await sequelize.query(query, {
      replacements: {
        groupMasterId,
        companyId,
        userId,
        pageSize,
        offset: offset ?? 0,
        search: search ?? "", // Ensure search is always provided
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    const countQuery = `SELECT 
    COUNT(ChatMessage.chatId) as count
FROM 
(
SELECT 
    ChatMessage.chatId,
    ChatMessage.companyId,
    ChatMessage.senderId,
    ChatMessage.receiverId,
    ChatMessage.groupMasterId,
    ChatMessage.groupMemberId,
    ChatMessage.type,
    ChatMessage.message,
    ChatMessage.isVisibleToSender,
    ChatMessage.status,
    ChatMessage.createdAt
    FROM 
    ChatMessages AS ChatMessage
    WHERE 
        ChatMessage.status = true AND ChatMessage.groupMasterId = :groupMasterId
        AND ChatMessage.companyId = :companyId
        AND (
            :search = '' 
            OR (ChatMessage.type = 'text' AND ChatMessage.message LIKE CONCAT('%', :search, '%'))
        )
        AND (
            SELECT chatId FROM GroupMessageStatuses AS groupMessageVisibleStatus WHERE (
                (
                    (groupMessageVisibleStatus.groupMemberId = (SELECT groupMemberId FROM GroupMembers WHERE userId = :userId AND groupMasterId = :groupMasterId LIMIT 1) AND groupMessageVisibleStatus.isVisible = true) 
                    OR ChatMessage.groupMemberId = (SELECT groupMemberId FROM GroupMembers WHERE userId = :userId AND groupMasterId = :groupMasterId LIMIT 1) and ChatMessage.isVisibleToSender = 1
                )
                AND groupMessageVisibleStatus.chatId = ChatMessage.chatId)
                LIMIT 1
        ) IS NOT NULL ORDER BY ChatMessage.createdAt DESC
) 
AS ChatMessage
LEFT JOIN Users AS senderDetail ON ChatMessage.senderId = senderDetail.userId
ORDER BY ChatMessage.createdAt ASC`;

    let totalCount = await sequelize.query(countQuery, {
      replacements: {
        groupMasterId,
        companyId,
        userId,
        pageSize,
        offset: offset ?? 0,
        search: search ?? "", // Ensure search is always provided
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: result,
      count: totalCount[0]?.count || 0,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

// module.exports.getReplyGroupChatMessagesByUser = async (req, res) => {
//   let groupMasterId = req.params.groupMasterId;
//   try {
//     let authUserId = req.user.userId;

//     let replyMessageCreatedAt = req?.query?.replyMessageCreatedAt;
//     let messageCreatedAt = req?.query?.messageCreatedAt;

//     let query = {
//       status: true,
//       groupMasterId: groupMasterId,
//       createdAt: { [Op.between]: [replyMessageCreatedAt, messageCreatedAt] },
//       companyId: req?.user?.companyId,
//     };

//     const groupMember = await GroupMember.findOne({
//       where: {
//         userId: authUserId,
//         groupMasterId: groupMasterId,
//         status: false,
//       },
//     });

//     if (groupMember) {
//       query["createdAt"] = { [Op.lt]: groupMember?.deleteTime };
//     }

//     let includes = [
//       {
//         model: User,
//         as: "senderDetail",
//         attributes: ["firstName", "lastName", "profileImage"],
//       },
//       {
//         model: GroupMaster,
//         as: "groupMasterDetail",
//         attributes: ["groupMasterId", "name", "status"],
//       },
//       {
//         model: ChatReactEmoji,
//         as: "reactions",
//         attributes: ["emoji"],
//         required: false,
//         include: [
//           {
//             model: User,
//             as: "senderDetail",
//             attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//           },
//         ],
//       },
//       {
//         model: GroupMemberHistoryMaster,
//         as: "groupMemberHistory",
//         attributes: [
//           "groupMemberHistoryMasterId",
//           "userMasterStatus",
//           "groupName",
//         ],
//         required: false,
//         include: [
//           {
//             model: GroupMemberHistory,
//             as: "groupMemberStatusHistories",
//             attributes: ["userId", "isSelf"], // Adjust attributes as per your User model
//             include: [
//               {
//                 model: User,
//                 as: "memberDetail",
//                 attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//               },
//             ],
//           },
//         ],
//       },
//       {
//         model: GroupMessageStatus,
//         as: "groupMessageStatus",
//         attributes: ["groupMemberId", "chatId", "messageReadDate", "isRead"],
//         where: {
//           isRead: true,
//         },
//         required: false,
//         include: [
//           {
//             model: GroupMember,
//             as: "groupMember",
//             attributes: ["userId", "groupMemberId"], // Adjust attributes as per your User model
//             include: [
//               {
//                 model: User,
//                 as: "memberDetail",
//                 attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//               },
//             ],
//           },
//         ],
//       },
//     ];
//     let allMessages = await ChatMessage.findAll({
//       where: query,
//       include: includes,
//       order: [["createdAt", "DESC"]],
//     });

//     allMessages = [...allMessages].sort((a, b) => a.createdAt - b.createdAt);

//     let result = [];
//     for (let msg of allMessages) {
//       let reactions = [];
//       msg = msg?.toJSON();
//       if (msg?.replyTo) {
//         let replyMessage = await ChatMessage.findOne({
//           where: {
//             uniqueId: msg?.replyTo,
//           },
//           include: [
//             {
//               model: User,
//               as: "senderDetail",
//               attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
//             },
//           ],
//         });
//         msg["replyMessage"] = replyMessage;
//       }

//       msg?.reactions?.forEach((data) => {
//         const emoji = data.emoji;
//         const sender = data.senderDetail;

//         // Check if the emoji already exists in the reactions array
//         const existingReaction = reactions.find((item) => item.emoji === emoji);

//         if (existingReaction) {
//           // If the emoji already exists, update count and sender details
//           existingReaction.count++;
//           existingReaction.senders.push(sender);
//         } else {
//           // If the emoji does not exist, add it to the reactions array
//           reactions.push({ emoji: emoji, count: 1, senders: [sender] });
//         }
//       });
//       msg.reactions = reactions;
//       result.push(msg);
//     }

//     return res.status(200).json({
//       status: 200,
//       data: result,
//     });
//   } catch (error) {
//     console.log(error);
//     let newErr = addErrorHandling(req, error);
//     return res
//       .status(500)
//       .json({ status: 500, message: "Internal server error", error: error });
//   }
// };

module.exports.getReplyGroupChatMessagesByUser = async (req, res) => {
  let groupMasterId = req.params.groupMasterId;
  try {
    let userId = req?.user?.userId;
    let companyId = req?.user?.companyId;

    let replyMessageCreatedAt = req?.query?.replyMessageCreatedAt;
    let messageCreatedAt = req?.query?.messageCreatedAt;

    let query = `SELECT ChatMessage.chatId, 
    ChatMessage.companyId, 
    ChatMessage.senderId, 
    ChatMessage.receiverId, 
    ChatMessage.groupMasterId, 
    ChatMessage.groupMemberId, 
    ChatMessage.groupMemberHistoryMasterId, 
    ChatMessage.uniqueId, 
    ChatMessage.replyTo, 
    ChatMessage.contentType, 
    ChatMessage.fileName, 
    ChatMessage.type, 
    ChatMessage.message, 
    ChatMessage.isReactMessage, 
    ChatMessage.isEdited, 
    ChatMessage.isMessage, 
    ChatMessage.isSend, 
    ChatMessage.isDeliver, 
    ChatMessage.isRead, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS messageReadDate,
    ChatMessage.isVisibleToSender, 
    ChatMessage.isVisibleToReceiver, 
    ChatMessage.status, 
    ChatMessage.videoRecordingDuration, 
    ChatMessage.createdBy, 
    ChatMessage.updatedBy, 
    ChatMessage.isOnlyEmojiFlag, 
    ChatMessage.iForwardMessageId, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt,

    JSON_OBJECT(
        'firstName', senderDetail.firstName,
        'lastName', senderDetail.lastName,
        'profileImage', senderDetail.profileImage
    ) AS senderDetail, 

    (
		SELECT JSON_OBJECT(
			'groupMasterId', groupMasterDetail.groupMasterId,
			'name', groupMasterDetail.name,
			'status', groupMasterDetail.status
		) FROM GroupMasters AS groupMasterDetail WHERE groupMasterDetail.groupMasterId = ChatMessage.groupMasterId
    ) AS groupMasterDetail,

    IFNULL(
		(SELECT JSON_ARRAYAGG(
			JSON_OBJECT(
				'count', reaction_counts.count,
				'emoji', reaction_counts.emoji,
				'senders', reaction_counts.senderDetail
			)
		) 
		FROM (
			SELECT 
				reactions.emoji,
				COUNT(reactions.emoji) AS count,
				JSON_ARRAYAGG(
					JSON_OBJECT(
						'userId', reactionSender.userId,
						'firstName', reactionSender.firstName,
						'lastName', reactionSender.lastName,
						'profileImage', reactionSender.profileImage
					)
				) AS senderDetail
			FROM ChatReactEmojis AS reactions
			LEFT JOIN Users AS reactionSender 
				ON reactions.senderId = reactionSender.userId
			WHERE reactions.uniqueId = ChatMessage.uniqueId
			GROUP BY reactions.emoji
		) AS reaction_counts)
	, JSON_ARRAY()) AS reactions,

    (
		SELECT 
			JSON_OBJECT(
				'groupMemberHistoryMasterId', groupMemberHistory.groupMemberHistoryMasterId,
                'userMasterStatus', groupMemberHistory.userMasterStatus,
				'groupName', groupMemberHistory.groupName,
				'groupMemberStatusHistories', (
				SELECT JSON_ARRAYAGG(
					JSON_OBJECT(
            'groupMemberHistoryId', groupMemberStatusHistories.groupMemberHistoryId,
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
		FROM GroupMemberHistoryMasters AS groupMemberHistory WHERE groupMemberHistory.groupMemberHistoryMasterId = ChatMessage.groupMemberHistoryMasterId
	) AS groupMemberHistory,

    (
		SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'groupMemberId', groupMessageStatus.groupMemberId,
        'chatId', groupMessageStatus.chatId,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(groupMessageStatus.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isRead', groupMessageStatus.isRead,
        'groupMember', (
			SELECT JSON_OBJECT(
					'userId', groupMessageStatusGroupMember.userId,
					'groupMemberId', groupMessageStatusGroupMember.groupMemberId,
					'memberDetail', JSON_OBJECT(
						'userId', groupMessageStatusMemberDetail.userId,
						'firstName', groupMessageStatusMemberDetail.firstName,
						'lastName', groupMessageStatusMemberDetail.lastName,
						'profileImage', groupMessageStatusMemberDetail.profileImage
					)
				) FROM GroupMembers AS groupMessageStatusGroupMember
            LEFT JOIN Users AS groupMessageStatusMemberDetail
            ON groupMessageStatusMemberDetail.userId = groupMessageStatusGroupMember.userId
            WHERE groupMessageStatusGroupMember.groupMemberId = groupMessageStatus.groupMemberId
		))
        ) FROM GroupMessageStatuses AS groupMessageStatus WHERE groupMessageStatus.isRead = true AND groupMessageStatus.chatId = ChatMessage.chatId
    ) AS groupMessageStatus,

    (SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'groupMemberId', groupMessageVisibleStatus.groupMemberId,
        'chatId', groupMessageVisibleStatus.chatId,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(groupMessageVisibleStatus.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isRead', groupMessageVisibleStatus.isRead
    ))
    FROM GroupMessageStatuses AS groupMessageVisibleStatus 
    WHERE groupMessageVisibleStatus.chatId = ChatMessage.chatId 
    AND (
        (groupMessageVisibleStatus.groupMemberId = (SELECT groupMemberId
        FROM GroupMembers
        WHERE userId = :userId
        AND groupMasterId = :groupMasterId
        LIMIT 1) AND groupMessageVisibleStatus.isVisible = true) 
        OR ChatMessage.groupMemberId = (SELECT groupMemberId
        FROM GroupMembers
        WHERE userId = :userId
        AND groupMasterId = :groupMasterId
        LIMIT 1) AND ChatMessage.isVisibleToSender = 1
    ) 
    ) AS groupMessageVisibleStatus,

    (
        SELECT JSON_OBJECT(
            'chatId', replyMessage.chatId, 
            'companyId', replyMessage.companyId, 
            'senderId', replyMessage.senderId, 
            'receiverId', replyMessage.receiverId, 
            'groupMasterId', replyMessage.groupMasterId, 
            'groupMemberId', replyMessage.groupMemberId, 
            'groupMemberHistoryMasterId', replyMessage.groupMemberHistoryMasterId, 
            'uniqueId', replyMessage.uniqueId, 
            'replyTo', replyMessage.replyTo, 
            'contentType', replyMessage.contentType, 
            'fileName', replyMessage.fileName, 
            'type', replyMessage.type, 
            'message', replyMessage.message, 
            'isReactMessage', replyMessage.isReactMessage, 
            'isEdited', replyMessage.isEdited, 
            'isMessage', replyMessage.isMessage, 
            'isSend', replyMessage.isSend, 
            'isDeliver', replyMessage.isDeliver, 
            'isRead', replyMessage.isRead, 
            'messageReadDate', DATE_FORMAT(CONVERT_TZ(replyMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'), 
            'isVisibleToSender', replyMessage.isVisibleToSender, 
            'isVisibleToReceiver', replyMessage.isVisibleToReceiver, 
            'status', replyMessage.status, 
            'videoRecordingDuration', replyMessage.videoRecordingDuration, 
            'createdBy', replyMessage.createdBy, 
            'updatedBy', replyMessage.updatedBy, 
            'isOnlyEmojiFlag', replyMessage.isOnlyEmojiFlag, 
            'iForwardMessageId', replyMessage.iForwardMessageId, 
            'createdAt', DATE_FORMAT(CONVERT_TZ(replyMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'), 
            'updatedAt', DATE_FORMAT(CONVERT_TZ(replyMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'), 
            'senderDetail', JSON_OBJECT(
                'userId', senderDetail.userId, 
                'firstName', senderDetail.firstName, 
                'lastName', senderDetail.lastName, 
                'profileImage', senderDetail.profileImage
            )
        )
        FROM ChatMessages AS replyMessage 
        LEFT OUTER JOIN Users AS senderDetail 
            ON replyMessage.senderId = senderDetail.userId 
        WHERE replyMessage.uniqueId = ChatMessage.replyTo
    ) AS replyMessage

FROM ChatMessages AS ChatMessage
LEFT OUTER JOIN Users AS senderDetail ON ChatMessage.senderId = senderDetail.userId 
WHERE ChatMessage.status = true 
AND ChatMessage.groupMasterId = :groupMasterId 
AND (
:messageCreatedAt = '' OR
(ChatMessage.createdAt BETWEEN :replyMessageCreatedAt AND :messageCreatedAt)
) 
AND ChatMessage.companyId = :companyId 
AND (
        SELECT chatId FROM GroupMessageStatuses AS groupMessageVisibleStatus WHERE (
            (
                (groupMessageVisibleStatus.groupMemberId = (SELECT groupMemberId
    FROM GroupMembers
    WHERE userId = :userId
    AND groupMasterId = :groupMasterId
    LIMIT 1) AND groupMessageVisibleStatus.isVisible = true) 
                OR ChatMessage.groupMemberId = (SELECT groupMemberId
    FROM GroupMembers
    WHERE userId = :userId
    AND groupMasterId = :groupMasterId
    LIMIT 1) and ChatMessage.isVisibleToSender = 1
            )
            AND groupMessageVisibleStatus.chatId = ChatMessage.chatId)
            LIMIT 1
    ) IS NOT NULL
ORDER BY ChatMessage.createdAt DESC`;

    let result = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
        replyMessageCreatedAt,
        messageCreatedAt: messageCreatedAt ?? "",
        groupMasterId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    return res.status(200).json({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.clearMemberChatConversation = async (userId, authUserId) => {
  try {
    let query = {
      senderId: authUserId,
      receiverId: userId,
    };
    await ChatMessage.update(
      { isVisibleToSender: false }, // Hide messages from the sender's view
      {
        where: query,
      }
    );
    let rcvQuery = {
      senderId: userId,
      receiverId: authUserId,
    };
    await ChatMessage.update(
      { isVisibleToReceiver: false }, // Hide messages from the sender's view
      {
        where: rcvQuery,
      }
    );

    //Remove User From Archive List
    // const UserData = await User.findOne({ where: { userId: authUserId } });
    // let vArchivedUser = UserData.vArchivedUser ? UserData.vArchivedUser.split(",") : [];
    // vArchivedUser = vArchivedUser.filter((id) => id != userId);

    // if (vArchivedUser.length > 0) {
    //   await User.update(
    //     { vArchivedUser: vArchivedUser.join(",") },
    //     {
    //       where: {
    //         userId: authUserId,
    //       },
    //     }
    //   );
    // } else {
    //   await User.update(
    //     { vArchivedUser: null },
    //     {
    //       where: {
    //         userId: authUserId,
    //       },
    //     }
    //   );
    // }

    return true;
  } catch (error) {
    throw error;
  }
};
module.exports.clearGroupChatConversation = async (groupMasterId, authUserId) => {
  try {
    const chatIdsArr = await ChatMessage.findAll({
      where: { groupMasterId: groupMasterId },
      attributes: ["chatId"],
    });

    const chatIds = chatIdsArr.map((val) => val.dataValues.chatId);
    // console.log("chatIds : ", chatIds);

    const groupMemberDetail = await GroupMember.findOne({
      where: { groupMasterId: groupMasterId, userId: authUserId },
      attributes: ["groupMemberId"],
    });

    await ChatMessage.update(
      { isVisibleToSender: false },
      {
        where: {
          groupMasterId: groupMasterId,
          groupMemberId: groupMemberDetail?.dataValues?.groupMemberId,
        },

        attributes: ["chatId"],
      }
    );

    let query = {
      chatId: chatIds,
      groupMemberId: groupMemberDetail?.groupMemberId,
      isVisible: true,
    };
    await GroupMessageStatus.update(
      { isVisible: false }, // Hide messages from the sender's view
      {
        where: query,
      }
    );

    //Remove Group From Archive List
    // const UserData = await User.findOne({ where: { userId: authUserId } });
    // let vArchivedGroup = UserData.vArchivedGroup ? UserData.vArchivedGroup.split(",") : [];
    // vArchivedGroup = vArchivedGroup.filter((id) => id != groupMasterId);

    // if (vArchivedGroup.length > 0) {
    //   await User.update(
    //     { vArchivedGroup: vArchivedGroup.join(",") },
    //     {
    //       where: {
    //         userId: authUserId,
    //       },
    //     }
    //   );
    // } else {
    //   await User.update(
    //     { vArchivedGroup: null },
    //     {
    //       where: {
    //         userId: authUserId,
    //       },
    //     }
    //   );
    // }

    return true;
  } catch (error) {
    throw error;
  }
};
module.exports.createChatMessage = async (data) => {
  try {
    data.createdBy = data.updatedBy = data?.senderId;
    data.isSend = true;

    if (data?.groupMasterId) {
      const groupMemberDetail = await GroupMember.findOne({
        where: {
          userId: data?.senderId,
          groupMasterId: data?.groupMasterId,
          companyId: data?.companyId,
        },
      });
      data.groupMemberId = groupMemberDetail?.groupMemberId;
    }

    //Find Forward Message Chat Id
    if (data?.iForwardMessageId) {
      const findForwardChatId = await ChatMessage.findOne({
        where: {
          uniqueId: data?.iForwardMessageId,
        },
      });

      if (findForwardChatId?.type == "text") {
        data.iForwardMessageId = findForwardChatId.chatId;
      } else {
        data.fileName = findForwardChatId?.fileName;
        data.message = findForwardChatId?.message;
      }
    }

    const newChatMessage = await ChatMessage.create(data);
    let groupMembers = [];
    if (data?.groupMasterId) {
      groupMembers = await GroupMember.findAll({
        where: {
          groupMasterId: data?.groupMasterId,
          companyId: data?.companyId,
          // groupMemberId: {
          //   [Op.ne]: data?.groupMemberId, // Exclude member sent by the current user
          // },
        },
      });

      // Create entries in GroupMessageStatus for each group member
      const statusEntries = groupMembers.map((member) => ({
        chatId: newChatMessage.chatId,
        groupMemberId: member.groupMemberId,
        isRead: member?.userId?.toString() === data?.senderId?.toString(),
        messageReadDate: member?.userId?.toString() === data?.senderId?.toString() ? new Date() : null,
      }));

      await GroupMessageStatus.bulkCreate(statusEntries);
    }

    let message = await ChatMessage.findOne({
      where: {
        chatId: newChatMessage?.chatId,
        companyId: data?.companyId,
      },
      include: [
        {
          model: User,
          as: "senderDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage", "isOnline", "lastSeenDate", "vArchivedUser"], // Adjust attributes as per your User model
        },
        {
          model: User,
          as: "recevierDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage", "isOnline", "lastSeenDate", "vArchivedUser"], // Adjust attributes as per your User model
        },
        {
          model: GroupMaster,
          as: "groupMasterDetail",
          attributes: ["name", "icon"],
        },
        {
          model: GroupMemberHistoryMaster,
          as: "groupMemberHistory",
          attributes: ["groupMemberHistoryMasterId", "userMasterStatus", "groupName"],
          required: false,
          include: [
            {
              model: GroupMemberHistory,
              as: "groupMemberStatusHistories",
              attributes: ["userId", "isSelf"], // Adjust attributes as per your User model
              include: [
                {
                  model: User,
                  as: "memberDetail",
                  attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
                },
              ],
            },
          ],
        },
        {
          model: ChatMessage,
          as: "forwardedMessage",
          include: [
            {
              model: User,
              as: "senderDetail",
              attributes: ["firstName", "lastName", "profileImage"],
            },
          ],
        },
      ],
    });

    message = message?.dataValues;
    if (data?.replyTo) {
      let replyMessage = await ChatMessage.findOne({
        where: {
          uniqueId: data?.replyTo,
        },
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
          },
        ],
      });
      message["replyMessage"] = replyMessage;
    }
    message["groupMembers"] = groupMembers;
    if (!data?.groupMasterId) {
      const favChat = await FavouriteChat.findOne({
        where: {
          status: true,
          memberId: data?.senderId,
          userId: data?.receiverId,
        },
        attributes: ["favouriteChatId", "memberId", "userId", "status"],
      });
      message["senderDetail"] = {
        ...message?.senderDetail?.dataValues,
        favChat,
      };
      const recFavChat = await FavouriteChat.findOne({
        where: {
          status: true,
          memberId: data?.receiverId,
          userId: data?.senderId,
        },
        attributes: ["favouriteChatId", "memberId", "userId", "status"],
      });
      message["recevierDetail"] = {
        ...message?.recevierDetail?.dataValues,
        favChat: recFavChat,
      };
    }
    return message;
  } catch (error) {
    console.error("Error sending message:", error);
    return { error: "Internal server error" };
  }
};

module.exports.readMessage = async (senderId, receiverId) => {
  try {
    //   const query = {
    //     chatId: chatId,
    //   };
    //   const messageData = {
    //     isRead: true,
    //     updatedBy: userId,
    //   };

    //   const messageUpdated = await ChatMessage.update(messageData, {
    //     where: query,
    //   }).then(() => {
    //     return ChatMessage.findByPk(chatId);
    //   });

    //   return messageUpdated;
    // } catch (error) {
    //   throw error;
    // }
    const query = {
      receiverId: receiverId,
      senderId: senderId,
      isRead: false,
    };
    const messageData = {
      isRead: true,
      updatedBy: receiverId,
      messageReadDate: new Date(),
    };

    const messageUpdated = await ChatMessage.update(messageData, {
      where: query,
    }).then(() => {
      return ChatMessage.findOne({
        where: { ...query, isRead: true },
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["firstName", "lastName", "profileImage"],
          },
          {
            model: User,
            as: "recevierDetail",
            attributes: ["firstName", "lastName", "profileImage"],
          },
        ],
        order: [["messageReadDate", "DESC"]],
      });
      return true;
    });
    return messageUpdated?.dataValues;
  } catch (error) {
    throw error;
  }
};

module.exports.unReadMessage = async (senderId, receiverId, chatId) => {
  try {
    const query = {
      receiverId: receiverId,
      senderId: senderId,
      chatId: chatId,
    };
    const messageData = {
      isRead: false,
      updatedBy: receiverId,
      messageReadDate: null,
    };

    const messageUpdated = await ChatMessage.update(messageData, {
      where: query,
    }).then(() => {
      return ChatMessage.findOne({
        where: query,
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["firstName", "lastName", "profileImage"],
          },
          {
            model: User,
            as: "recevierDetail",
            attributes: ["firstName", "lastName", "profileImage"],
          },
        ],
      });

      return true;
    });

    return messageUpdated;
  } catch (error) {
    throw error;
  }
};

module.exports.readUnReadMessage = async (senderId, receiverId, chatId) => {
  try {
    const query = {
      receiverId: receiverId,
      senderId: senderId,
      chatId: chatId,
    };
    const messageData = {
      isRead: true,
      updatedBy: receiverId,
      messageReadDate: new Date(),
    };

    const messageUpdated = await ChatMessage.update(messageData, {
      where: query,
    }).then(() => {
      return ChatMessage.findOne({
        where: query,
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["firstName", "lastName", "profileImage"],
          },
          {
            model: User,
            as: "recevierDetail",
            attributes: ["firstName", "lastName", "profileImage"],
          },
        ],
      });

      return true;
    });

    // return res.status(200).send({ status: 200, data: messageUpdated });
    return messageUpdated?.dataValues;
  } catch (error) {
    throw error;
  }
};
module.exports.readGroupMessage = async (groupHistoryMasterId, receiverId) => {
  try {
    const groupMemberDetail = await GroupMember.findOne({
      where: {
        userId: receiverId,
        groupMasterId: groupHistoryMasterId,
      },
    });

    const query = {
      groupMemberId: groupMemberDetail?.groupMemberId,
    };
    const messageData = {
      isRead: true,
      messageReadDate: new Date(),
    };

    const messageUpdated = await GroupMessageStatus.update(messageData, {
      where: query,
    }).then(() => {
      return GroupMessageStatus.findOne({
        where: query,
        include: [
          {
            model: GroupMember,
            as: "groupMember",
            attributes: ["userId", "groupMemberId"], // Adjust attributes as per your User model
            include: [
              {
                model: User,
                as: "memberDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
              },
            ],
          },
        ],
      });
      return true;
    });
    return messageUpdated;
  } catch (error) {
    throw error;
  }
};
module.exports.unReadGroupMessage = async (groupMasterId, receiverId, chatId) => {
  // const { groupMasterId, receiverId, chatId } = req.body;
  try {
    const groupMemberDetail = await GroupMember.findOne({
      where: {
        userId: receiverId,
        groupMasterId: groupMasterId,
      },
    });

    const query = {
      groupMemberId: groupMemberDetail?.groupMemberId,
      chatId: chatId,
    };
    const messageData = {
      isRead: false,
      messageReadDate: null,
    };

    const messageUpdated = await GroupMessageStatus.update(messageData, {
      where: query,
    }).then(() => {
      return GroupMessageStatus.findOne({
        where: query,
        include: [
          {
            model: GroupMember,
            as: "groupMember",
            attributes: ["userId", "groupMemberId"], // Adjust attributes as per your User model
            include: [
              {
                model: User,
                as: "memberDetail",
                attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
              },
            ],
          },
        ],
      });

      return true;
    });

    return messageUpdated;
  } catch (error) {
    throw error;
  }
};
module.exports.readUnReadGroupMessage = async (groupMasterId, receiverId, chatId) => {
  // const { groupMasterId, receiverId, chatId } = req.body;

  try {
    const groupMemberDetail = await GroupMember.findOne({
      where: {
        userId: receiverId,
        groupMasterId: groupMasterId,
      },
    });
    // console.log("groupMasterId : ", groupMasterId, receiverId);
    // console.log("groupMemberDetail : ", groupMemberDetail);

    if (groupMemberDetail) {
      const query = {
        groupMemberId: groupMemberDetail?.groupMemberId,
        chatId: chatId,
      };
      const messageData = {
        isRead: true,
        messageReadDate: new Date(),
      };

      let messageUpdated = await GroupMessageStatus.update(messageData, {
        where: query,
      }).then(() => {
        return GroupMessageStatus.findOne({
          where: query,
          include: [
            {
              model: GroupMember,
              as: "groupMember",
              attributes: ["userId", "groupMemberId"], // Adjust attributes as per your User model
              include: [
                {
                  model: User,
                  as: "memberDetail",
                  attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
                },
              ],
            },
            {
              model: ChatMessage,
              as: "chatMessage",
              attributes: ["chatId", "uniqueId"], // Adjust attributes as per your User model
            },
          ],
        });

        return true;
      });
      messageUpdated = messageUpdated?.toJSON();
      messageUpdated["uniqueId"] = messageUpdated?.chatMessage?.uniqueId;

      return messageUpdated;
    } else {
      console.log("In Else");
      return true;
    }
  } catch (error) {
    throw error;
  }
};
// module.exports.getUsersWithChat = async (req, res) => {
//   try {
//     const userId = req?.user?.userId;
//     const senders = await ChatMessage.findAll({
//       where: {
//         receiverId: userId,
//         isVisibleToReceiver: true,
//         companyId: req?.user?.companyId,
//       },
//       attributes: ["senderId"],
//       include: [
//         {
//           model: User,
//           as: "senderDetail",
//           attributes: [
//             "userId",
//             "firstName",
//             "lastName",
//             "profileImage",
//             "isOnline",
//             "lastSeenDate",
//           ], // Adjust attributes as per your User model
//         },
//       ],
//       group: ["senderId"],
//     });

//     const receivers = await ChatMessage.findAll({
//       where: {
//         senderId: userId,
//         receiverId: { [Op.ne]: null },
//         isVisibleToSender: true,
//       },
//       attributes: ["receiverId"],
//       include: [
//         {
//           model: User,
//           as: "recevierDetail",
//           attributes: [
//             "userId",
//             "firstName",
//             "lastName",
//             "profileImage",
//             "isOnline",
//             "lastSeenDate",
//           ], // Adjust attributes as per your User model
//         },
//       ],
//       group: ["receiverId"],
//     });

//     const usersWithChat = [...senders, ...receivers].map((message) => {
//       if (message?.dataValues?.senderDetail?.dataValues) {
//         return message?.dataValues?.senderDetail?.dataValues;
//       }
//       if (message?.dataValues?.recevierDetail?.dataValues) {
//         return message?.dataValues?.recevierDetail?.dataValues;
//       }
//     });

//     const uniqueArray = Array.from(
//       new Set(usersWithChat.map(JSON.stringify))
//     ).map(JSON.parse);

//     let results = [];
//     for (const val of uniqueArray) {
//       const unreadCount = await ChatMessage.count({
//         where: {
//           senderId: val.userId,
//           receiverId: userId,
//           isRead: false,
//           status: true,
//         },
//       });
//       const lastMessage = await ChatMessage.findOne({
//         where: {
//           status: true,
//           [Op.or]: [
//             {
//               [Op.and]: [
//                 { isVisibleToReceiver: true },
//                 { senderId: val.userId },
//                 { receiverId: userId },
//               ],
//             },
//             {
//               [Op.and]: [
//                 { isVisibleToSender: true },
//                 { senderId: userId },
//                 { receiverId: val.userId },
//               ],
//             },
//           ],
//         },
//         order: [["createdAt", "DESC"]],
//       });
//       const favChat = await FavouriteChat.findOne({
//         where: {
//           status: true,
//           memberId: val.userId,
//           userId: userId,
//         },
//         attributes: ["favouriteChatId", "memberId", "userId", "status"],
//       });

//       val["unreadCount"] = unreadCount;
//       val["lastMessage"] = lastMessage;
//       val["favChat"] = favChat;
//       if (lastMessage?.dataValues) {
//         results.push(val);
//       }
//     }

//     // // Sort the results array by the timestamp of the last message (most recent first)
//     // results?.sort(
//     //   (a, b) =>
//     //     new Date(b?.lastMessage?.createdAt) -
//     //     new Date(a?.lastMessage?.createdAt)
//     // );

//     // Sort the results array
//     results?.sort((a, b) => {
//       // Check if both have favChat
//       const aHasFavChat = a.favChat ? 1 : 0;
//       const bHasFavChat = b.favChat ? 1 : 0;

//       // Sort by favChat first
//       if (aHasFavChat !== bHasFavChat) {
//         return bHasFavChat - aHasFavChat; // favChat items remain at the top
//       }

//       // If both are either favChat or non-favChat, sort by createdAt
//       const aCreatedAt = a?.lastMessage?.createdAt
//         ? new Date(a.lastMessage.createdAt).getTime()
//         : 0;
//       const bCreatedAt = b?.lastMessage?.createdAt
//         ? new Date(b.lastMessage.createdAt).getTime()
//         : 0;

//       return bCreatedAt - aCreatedAt; // Most recent createdAt comes first
//     });

//     //add fav sorting
//     return res.status(200).send({
//       status: 200,
//       data: results,
//     });
//   } catch (error) {
//     console.error("Error get chat users:", error);
//     let newErr = addErrorHandling(req, error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

module.exports.getUsersWithChat = async (req, res) => {
  try {
    const userId = req?.user?.userId;
    const companyId = req?.user?.companyId;

    let query = `WITH CombinedUsers AS (
    -- Get senders
    SELECT 
        senderDetail.userId AS userId, 
        senderDetail.firstName AS firstName, 
        senderDetail.lastName AS lastName, 
        senderDetail.profileImage AS profileImage, 
        senderDetail.isOnline AS isOnline, 
        DATE_FORMAT(CONVERT_TZ(senderDetail.lastSeenDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS lastSeenDate,
        senderDetail.createdAt AS createdAt
    FROM ChatMessages AS ChatMessage 
    LEFT JOIN Users AS senderDetail 
        ON ChatMessage.senderId = senderDetail.userId 
    WHERE ChatMessage.receiverId = :userId 
        AND ChatMessage.isVisibleToReceiver = TRUE 
        AND ChatMessage.companyId = :companyId 

    UNION ALL

    -- Get receivers
    SELECT 
        recevierDetail.userId AS userId, 
        recevierDetail.firstName AS firstName, 
        recevierDetail.lastName AS lastName, 
        recevierDetail.profileImage AS profileImage, 
        recevierDetail.isOnline AS isOnline,
        DATE_FORMAT(CONVERT_TZ(recevierDetail.lastSeenDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS lastSeenDate,
        recevierDetail.createdAt AS createdAt
    FROM ChatMessages AS ChatMessage 
    LEFT JOIN Users AS recevierDetail 
        ON ChatMessage.receiverId = recevierDetail.userId 
    WHERE ChatMessage.senderId = :userId 
        AND ChatMessage.receiverId IS NOT NULL 
        AND ChatMessage.isVisibleToSender = TRUE 
)

SELECT userId,userId as userMemberId, firstName, lastName, profileImage, CASE WHEN isOnline = 1 THEN 'true' ELSE 'false' END AS isOnline, lastSeenDate, createdAt,
	
    -- Count of unread messages
    (
         SELECT COUNT(*) 
         FROM ChatMessages AS UnreadMessages 
         WHERE UnreadMessages.senderId = userMemberId 
         AND UnreadMessages.receiverId = :userId 
         AND UnreadMessages.isRead = FALSE 
         AND UnreadMessages.status = TRUE
    ) AS unreadCount,
    
     -- Last message JSON object
    (
        SELECT JSON_OBJECT(
            'chatId', ChatMessage.chatId,
            'companyId', ChatMessage.companyId,
            'senderId', ChatMessage.senderId,
            'receiverId', ChatMessage.receiverId,
            'groupMasterId', ChatMessage.groupMasterId,
            'groupMemberId', ChatMessage.groupMemberId,
            'groupMemberHistoryMasterId', ChatMessage.groupMemberHistoryMasterId,
            'uniqueId', ChatMessage.uniqueId,
            'replyTo', ChatMessage.replyTo,
            'contentType', ChatMessage.contentType,
            'fileName', ChatMessage.fileName,
            'type', ChatMessage.type,
            'message', ChatMessage.message,
            'isReactMessage', ChatMessage.isReactMessage,
            'isEdited', ChatMessage.isEdited,
            'isMessage', ChatMessage.isMessage,
            'isSend', ChatMessage.isSend,
            'isDeliver', ChatMessage.isDeliver,
            'isRead', ChatMessage.isRead,
            'messageReadDate', ChatMessage.messageReadDate,
            'isVisibleToSender', ChatMessage.isVisibleToSender,
            'isVisibleToReceiver', ChatMessage.isVisibleToReceiver,
            'status', ChatMessage.status,
            'videoRecordingDuration', ChatMessage.videoRecordingDuration,
            'createdBy', ChatMessage.createdBy,
            'updatedBy', ChatMessage.updatedBy,
            'isOnlyEmojiFlag', ChatMessage.isOnlyEmojiFlag,
            'iForwardMessageId', ChatMessage.iForwardMessageId,
            'createdAt', DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
            'updatedAt', DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z')
        ) 
        FROM ChatMessages AS ChatMessage
        WHERE (
                (ChatMessage.isVisibleToReceiver = TRUE 
                    AND ChatMessage.senderId = userMemberId
                    AND ChatMessage.receiverId = :userId) 
                OR 
                (ChatMessage.isVisibleToSender = TRUE 
                    AND ChatMessage.senderId = :userId 
                    AND ChatMessage.receiverId = userMemberId)
            ) 
            AND ChatMessage.status = TRUE 
        ORDER BY ChatMessage.createdAt DESC 
        LIMIT 1
    ) AS lastMessage,
    
    -- Favorite chat JSON object
    (
        SELECT JSON_OBJECT(
            'favouriteChatId', FavouriteChat.favouriteChatId,
            'memberId', FavouriteChat.memberId,
            'userId', FavouriteChat.userId,
            'status', CAST(FavouriteChat.status AS UNSIGNED) = 1
        ) 
        FROM FavouriteChats AS FavouriteChat 
        WHERE FavouriteChat.status = TRUE 
            AND FavouriteChat.memberId = userMemberId
            AND FavouriteChat.userId = :userId 
        LIMIT 1
    ) AS favChat
FROM (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY userId ORDER BY createdAt DESC) AS rn
    FROM CombinedUsers
) AS RankedUsers
WHERE rn = 1
ORDER BY (favChat IS NOT NULL) DESC, STR_TO_DATE(JSON_UNQUOTE(JSON_EXTRACT(lastMessage, '$.createdAt')), '%Y-%m-%dT%H:%i:%s.000Z') DESC`;

    let results = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    //add fav sorting
    return res.status(200).send({
      status: 200,
      data: results,
    });
  } catch (error) {
    console.error("Error get chat users:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.editMessage = async (data) => {
  try {
    const messageDetail = await ChatMessage.findOne({
      where: { uniqueId: data.uniqueId, status: true },
      include: [
        {
          model: User,
          as: "senderDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage"],
        },
        {
          model: GroupMaster,
          as: "groupMasterDetail",
          attributes: ["name"],
        },
      ],
    });
    if (messageDetail) {
      messageDetail.isEdited = true;
      messageDetail.message = data.message;
      messageDetail.updatedBy = data?.senderId;
      messageDetail.isOnlyEmojiFlag = data?.isOnlyEmojiFlag;
      await messageDetail.save();
    }
    return messageDetail?.dataValues;
  } catch (error) {
    console.error("Error editing message:", error);
    return { error: "Internal server error" };
  }
};

module.exports.addFavChat = async (req, res) => {
  try {
    let data = req?.body;
    data.userId = data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const addFav = await FavouriteChat.create(data);

    return res.status(200).json({
      status: 200,
      data: addFav,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.removeFavChat = async (req, res) => {
  try {
    const favouriteChatId = req?.params?.id;

    const updateData = await FavouriteChat.update({ status: false, updatedBy: req?.user?.userId }, { where: { favouriteChatId: favouriteChatId } }).then(() => {
      return FavouriteChat.findByPk(favouriteChatId);
    });

    return res.status(200).json({
      status: 200,
      data: updateData,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.deleteMessage = async (data) => {
  try {
    const messageDetail = await ChatMessage.findOne({
      where: { uniqueId: data.uniqueId, status: true },
      include: [
        {
          model: User,
          as: "senderDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage"],
        },
      ],
    });
    if (messageDetail) {
      messageDetail.status = false;
      messageDetail.updatedBy = data?.senderId;
      await messageDetail.save();
    }
    return messageDetail?.dataValues;
  } catch (error) {
    console.error("Error delete message:", error);
    return { error: "Internal server error" };
  }
};

module.exports.getGroupMembers = async (data) => {
  try {
    const groupMembers = await GroupMember.findAll({
      where: {
        groupMasterId: data?.groupMasterId,
      },
    });
    const members = groupMembers?.map((member) => member?.userId);
    return members;
  } catch (err) {
    console.error("Error getting group members:", err);
    return { error: "Internal server error" };
  }
};

module.exports.updateUserLastSeen = async (userId, lastSeen) => {
  try {
    if (userId) {
      await User.update(
        { lastSeenDate: lastSeen, isOnline: false },
        {
          where: { userId: userId },
        }
      );
    }
    return true;
  } catch (error) {
    console.error("Error delete message:", error);
    return { error: "Internal server error" };
  }
};

module.exports.updateUserOnlineStatus = async (userId) => {
  try {
    if (userId) {
      await User.update(
        { isOnline: true },
        {
          where: { userId: userId },
        }
      );
    }
    return true;
  } catch (error) {
    console.error("Error delete message:", error);
    return { error: "Internal server error" };
  }
};
module.exports.getNewChatMessagesByUser = async (req, res) => {
  let senderId = parseInt(req?.params?.userId);
  try {
    let receiverId = parseInt(req?.user?.userId);
    let companyId = req?.user?.companyId;
    let lastMessageCreatedAt = req?.query?.since;

    let query = `SELECT 
    ChatMessage.chatId, 
    ChatMessage.companyId, 
    ChatMessage.senderId, 
    ChatMessage.receiverId, 
    ChatMessage.groupMasterId, 
    ChatMessage.groupMemberId, 
    ChatMessage.groupMemberHistoryMasterId, 
    ChatMessage.uniqueId, 
    ChatMessage.replyTo, 
    ChatMessage.contentType, 
    ChatMessage.fileName, 
    ChatMessage.type, 
    ChatMessage.message, 
    ChatMessage.isReactMessage, 
    ChatMessage.isEdited, 
    ChatMessage.isMessage, 
    ChatMessage.isSend, 
    ChatMessage.isDeliver, 
    ChatMessage.isRead, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS messageReadDate,
    ChatMessage.isVisibleToSender, 
    ChatMessage.isVisibleToReceiver, 
    ChatMessage.status, 
    ChatMessage.videoRecordingDuration, 
    ChatMessage.createdBy, 
    ChatMessage.updatedBy, 
    ChatMessage.isOnlyEmojiFlag, 
    ChatMessage.iForwardMessageId, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt,

    -- Sender Details as JSON
    JSON_OBJECT(
        'firstName', senderDetail.firstName,
        'lastName', senderDetail.lastName,
        'profileImage', senderDetail.profileImage
    ) AS senderDetail, 

    -- Receiver Details as JSON
    JSON_OBJECT(
        'firstName', receiverDetail.firstName,
        'lastName', receiverDetail.lastName,
        'profileImage', receiverDetail.profileImage
    ) AS recevierDetail, 

    -- Reactions as JSON
    IFNULL(
		(SELECT JSON_ARRAYAGG(
			JSON_OBJECT(
				'count', reaction_counts.count,
				'emoji', reaction_counts.emoji,
				'senders', reaction_counts.senders
			)
		) 
		FROM (
			SELECT 
				reactions.emoji,
				COUNT(reactions.emoji) AS count,
				JSON_ARRAYAGG(
					JSON_OBJECT(
						'userId', reactionSender.userId,
						'firstName', reactionSender.firstName,
						'lastName', reactionSender.lastName,
						'profileImage', reactionSender.profileImage
					)
				) AS senders
			FROM ChatReactEmojis AS reactions
			LEFT JOIN Users AS reactionSender 
				ON reactions.senderId = reactionSender.userId
			WHERE reactions.uniqueId = ChatMessage.uniqueId
			GROUP BY reactions.emoji
		) AS reaction_counts)
	, JSON_ARRAY()) AS reactions,    

  (SELECT JSON_OBJECT(
        'chatId', forwardedMessage.chatId,
        'companyId', forwardedMessage.companyId,
        'senderId', forwardedMessage.senderId,
        'receiverId', forwardedMessage.receiverId,
        'groupMasterId', forwardedMessage.groupMasterId,
        'groupMemberId', forwardedMessage.groupMemberId,
        'groupMemberHistoryMasterId', forwardedMessage.groupMemberHistoryMasterId,
        'uniqueId', forwardedMessage.uniqueId,
        'replyTo', forwardedMessage.replyTo,
        'contentType', forwardedMessage.contentType,
        'fileName', forwardedMessage.fileName,
        'type', forwardedMessage.type,
        'message', forwardedMessage.message,
        'isReactMessage', forwardedMessage.isReactMessage,
        'isEdited', forwardedMessage.isEdited,
        'isMessage', forwardedMessage.isMessage,
        'isSend', forwardedMessage.isSend,
        'isDeliver', forwardedMessage.isDeliver,
        'isRead', forwardedMessage.isRead,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(forwardedMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isVisibleToSender', forwardedMessage.isVisibleToSender,
        'isVisibleToReceiver', forwardedMessage.isVisibleToReceiver,
        'status', forwardedMessage.status,
        'videoRecordingDuration', forwardedMessage.videoRecordingDuration,
        'createdBy', forwardedMessage.createdBy,
        'updatedBy', forwardedMessage.updatedBy,
        'isOnlyEmojiFlag', forwardedMessage.isOnlyEmojiFlag,
        'iForwardMessageId', forwardedMessage.iForwardMessageId,
        'createdAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'updatedAt', DATE_FORMAT(CONVERT_TZ(forwardedMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'senderDetail', JSON_OBJECT(
            'userId', forwardedSender.userId,
            'firstName', forwardedSender.firstName,
            'lastName', forwardedSender.lastName,
            'profileImage', forwardedSender.profileImage
        )
    )
    FROM 
    ChatMessages AS forwardedMessage
    LEFT JOIN Users AS forwardedSender ON forwardedMessage.senderId = forwardedSender.userId
    WHERE ChatMessage.iForwardMessageId = forwardedMessage.chatId) AS forwardedMessage,

    -- Replied Message as JSON
    (
        SELECT JSON_OBJECT(
            'chatId', repliedMessage.chatId, 
            'companyId', repliedMessage.companyId, 
            'senderId', repliedMessage.senderId, 
            'receiverId', repliedMessage.receiverId, 
            'groupMasterId', repliedMessage.groupMasterId, 
            'groupMemberId', repliedMessage.groupMemberId, 
            'groupMemberHistoryMasterId', repliedMessage.groupMemberHistoryMasterId, 
            'uniqueId', repliedMessage.uniqueId, 
            'replyTo', repliedMessage.replyTo, 
            'contentType', repliedMessage.contentType, 
            'fileName', repliedMessage.fileName, 
            'type', repliedMessage.type, 
            'message', repliedMessage.message, 
            'isReactMessage', repliedMessage.isReactMessage, 
            'isEdited', repliedMessage.isEdited, 
            'isMessage', repliedMessage.isMessage, 
            'isSend', repliedMessage.isSend, 
            'isDeliver', repliedMessage.isDeliver, 
            'isRead', repliedMessage.isRead, 
            'messageReadDate', repliedMessage.messageReadDate, 
            'isVisibleToSender', repliedMessage.isVisibleToSender, 
            'isVisibleToReceiver', repliedMessage.isVisibleToReceiver, 
            'status', repliedMessage.status, 
            'videoRecordingDuration', repliedMessage.videoRecordingDuration, 
            'createdBy', repliedMessage.createdBy, 
            'updatedBy', repliedMessage.updatedBy, 
            'isOnlyEmojiFlag', repliedMessage.isOnlyEmojiFlag, 
            'iForwardMessageId', repliedMessage.iForwardMessageId, 
            'createdAt', DATE_FORMAT(CONVERT_TZ(repliedMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
            'updatedAt', DATE_FORMAT(CONVERT_TZ(repliedMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
            'senderDetail', JSON_OBJECT(
                'userId', senderDetail.userId, 
                'firstName', senderDetail.firstName,
                'lastName', senderDetail.lastName,
                'profileImage', senderDetail.profileImage
            )
        ) 
        FROM ChatMessages AS repliedMessage 
        LEFT OUTER JOIN Users AS senderDetail 
            ON repliedMessage.senderId = senderDetail.userId 
        WHERE repliedMessage.uniqueId = ChatMessage.replyTo
    ) AS replyMessage

FROM ChatMessages AS ChatMessage 

-- Joins
LEFT OUTER JOIN Users AS senderDetail 
    ON ChatMessage.senderId = senderDetail.userId 

LEFT OUTER JOIN Users AS receiverDetail 
    ON ChatMessage.receiverId = receiverDetail.userId 

WHERE 
    (
      (ChatMessage.isVisibleToReceiver = TRUE AND ChatMessage.senderId = :senderId AND ChatMessage.receiverId = :receiverId) 
      OR 
      (ChatMessage.isVisibleToSender = TRUE AND ChatMessage.senderId = :receiverId AND ChatMessage.receiverId = :senderId)
    ) 
    AND ChatMessage.status = TRUE 
    AND (
      :lastMessageCreatedAt = '' OR
      (ChatMessage.createdAt > :lastMessageCreatedAt)
    ) 
    AND ChatMessage.companyId = :companyId 

ORDER BY ChatMessage.createdAt ASC`;

    let result = await sequelize.query(query, {
      replacements: {
        companyId,
        lastMessageCreatedAt: lastMessageCreatedAt ?? "",
        senderId,
        receiverId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    return res.status(200).json({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

// this is used to get last message and unread count after getting internet
module.exports.getLastChatMessageUser = async (req, res) => {
  try {
    const userId = req?.user?.userId;
    const companyId = req?.user?.companyId;

    let query = `WITH CombinedUsers AS (
    -- Get senders
    SELECT 
        senderDetail.userId AS userId, 
        senderDetail.firstName AS firstName, 
        senderDetail.lastName AS lastName, 
        senderDetail.profileImage AS profileImage, 
        senderDetail.isOnline AS isOnline, 
        DATE_FORMAT(CONVERT_TZ(senderDetail.lastSeenDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS lastSeenDate,
        senderDetail.createdAt AS createdAt
    FROM ChatMessages AS ChatMessage 
    LEFT JOIN Users AS senderDetail 
        ON ChatMessage.senderId = senderDetail.userId 
    WHERE ChatMessage.receiverId = :userId 
        AND ChatMessage.isVisibleToReceiver = TRUE 
        AND ChatMessage.isRead = FALSE 
        AND ChatMessage.status = TRUE 
        AND ChatMessage.companyId = :companyId     
)

SELECT userId,userId as userMemberId, firstName, lastName, profileImage, CASE WHEN isOnline = 1 THEN 'true' ELSE 'false' END AS isOnline, lastSeenDate, createdAt,
	
    -- Count of unread messages
    (
         SELECT COUNT(*) 
         FROM ChatMessages AS UnreadMessages 
         WHERE UnreadMessages.senderId = userMemberId 
         AND UnreadMessages.receiverId = :userId 
         AND UnreadMessages.isRead = FALSE 
         AND UnreadMessages.status = TRUE
    ) AS unreadCount,
    
     -- Last message JSON object
    (
        SELECT JSON_OBJECT(
            'chatId', ChatMessage.chatId,
            'companyId', ChatMessage.companyId,
            'senderId', ChatMessage.senderId,
            'receiverId', ChatMessage.receiverId,
            'groupMasterId', ChatMessage.groupMasterId,
            'groupMemberId', ChatMessage.groupMemberId,
            'groupMemberHistoryMasterId', ChatMessage.groupMemberHistoryMasterId,
            'uniqueId', ChatMessage.uniqueId,
            'replyTo', ChatMessage.replyTo,
            'contentType', ChatMessage.contentType,
            'fileName', ChatMessage.fileName,
            'type', ChatMessage.type,
            'message', ChatMessage.message,
            'isReactMessage', ChatMessage.isReactMessage,
            'isEdited', ChatMessage.isEdited,
            'isMessage', ChatMessage.isMessage,
            'isSend', ChatMessage.isSend,
            'isDeliver', ChatMessage.isDeliver,
            'isRead', ChatMessage.isRead,
            'messageReadDate', ChatMessage.messageReadDate,
            'isVisibleToSender', ChatMessage.isVisibleToSender,
            'isVisibleToReceiver', ChatMessage.isVisibleToReceiver,
            'status', ChatMessage.status,
            'videoRecordingDuration', ChatMessage.videoRecordingDuration,
            'createdBy', ChatMessage.createdBy,
            'updatedBy', ChatMessage.updatedBy,
            'isOnlyEmojiFlag', ChatMessage.isOnlyEmojiFlag,
            'iForwardMessageId', ChatMessage.iForwardMessageId,
            'createdAt', DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
            'updatedAt', DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z')
        ) 
        FROM ChatMessages AS ChatMessage
        WHERE (
                (ChatMessage.isVisibleToReceiver = TRUE 
                    AND ChatMessage.senderId = userMemberId
                    AND ChatMessage.receiverId = :userId) 
                OR 
                (ChatMessage.isVisibleToSender = TRUE 
                    AND ChatMessage.senderId = :userId 
                    AND ChatMessage.receiverId = userMemberId)
            ) 
            AND ChatMessage.status = TRUE 
        ORDER BY ChatMessage.createdAt DESC 
        LIMIT 1
    ) AS lastMessage,
    
    -- Favorite chat JSON object
    (
        SELECT JSON_OBJECT(
            'favouriteChatId', FavouriteChat.favouriteChatId,
            'memberId', FavouriteChat.memberId,
            'userId', FavouriteChat.userId,
            'status', CAST(FavouriteChat.status AS UNSIGNED) = 1
        ) 
        FROM FavouriteChats AS FavouriteChat 
        WHERE FavouriteChat.status = TRUE 
            AND FavouriteChat.memberId = userMemberId
            AND FavouriteChat.userId = :userId 
        LIMIT 1
    ) AS favChat
FROM (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY userId ORDER BY createdAt DESC) AS rn
    FROM CombinedUsers
) AS RankedUsers
WHERE rn = 1
ORDER BY (favChat IS NOT NULL) DESC, STR_TO_DATE(JSON_UNQUOTE(JSON_EXTRACT(lastMessage, '$.createdAt')), '%Y-%m-%dT%H:%i:%s.000Z') DESC`;

    let results = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    //add fav sorting
    return res.status(200).send({
      status: 200,
      data: results,
    });
  } catch (error) {
    console.error("Error get chat users:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getNewGroupChatMessagesByUser = async (req, res) => {
  let groupMasterId = req.params.groupMasterId;
  try {
    let userId = req?.user?.userId;
    let companyId = req?.user?.companyId;

    let lastMessageCreatedAt = req?.query?.since;

    let query = `SELECT ChatMessage.chatId, 
    ChatMessage.companyId, 
    ChatMessage.senderId, 
    ChatMessage.receiverId, 
    ChatMessage.groupMasterId, 
    ChatMessage.groupMemberId, 
    ChatMessage.groupMemberHistoryMasterId, 
    ChatMessage.uniqueId, 
    ChatMessage.replyTo, 
    ChatMessage.contentType, 
    ChatMessage.fileName, 
    ChatMessage.type, 
    ChatMessage.message, 
    ChatMessage.isReactMessage, 
    ChatMessage.isEdited, 
    ChatMessage.isMessage, 
    ChatMessage.isSend, 
    ChatMessage.isDeliver, 
    ChatMessage.isRead, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS messageReadDate,
    ChatMessage.isVisibleToSender, 
    ChatMessage.isVisibleToReceiver, 
    ChatMessage.status, 
    ChatMessage.videoRecordingDuration, 
    ChatMessage.createdBy, 
    ChatMessage.updatedBy, 
    ChatMessage.isOnlyEmojiFlag, 
    ChatMessage.iForwardMessageId, 
    DATE_FORMAT(CONVERT_TZ(ChatMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS createdAt,
    DATE_FORMAT(CONVERT_TZ(ChatMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z') AS updatedAt,

    JSON_OBJECT(
        'firstName', senderDetail.firstName,
        'lastName', senderDetail.lastName,
        'profileImage', senderDetail.profileImage
    ) AS senderDetail, 

    (
		SELECT JSON_OBJECT(
			'groupMasterId', groupMasterDetail.groupMasterId,
			'name', groupMasterDetail.name,
			'status', groupMasterDetail.status
		) FROM GroupMasters AS groupMasterDetail WHERE groupMasterDetail.groupMasterId = ChatMessage.groupMasterId
    ) AS groupMasterDetail,

    IFNULL(
		(SELECT JSON_ARRAYAGG(
			JSON_OBJECT(
				'count', reaction_counts.count,
				'emoji', reaction_counts.emoji,
				'senders', reaction_counts.senderDetail
			)
		) 
		FROM (
			SELECT 
				reactions.emoji,
				COUNT(reactions.emoji) AS count,
				JSON_ARRAYAGG(
					JSON_OBJECT(
						'userId', reactionSender.userId,
						'firstName', reactionSender.firstName,
						'lastName', reactionSender.lastName,
						'profileImage', reactionSender.profileImage
					)
				) AS senderDetail
			FROM ChatReactEmojis AS reactions
			LEFT JOIN Users AS reactionSender 
				ON reactions.senderId = reactionSender.userId
			WHERE reactions.uniqueId = ChatMessage.uniqueId
			GROUP BY reactions.emoji
		) AS reaction_counts)
	, JSON_ARRAY()) AS reactions,

    (
		SELECT 
			JSON_OBJECT(
				'groupMemberHistoryMasterId', groupMemberHistory.groupMemberHistoryMasterId,
                'userMasterStatus', groupMemberHistory.userMasterStatus,
				'groupName', groupMemberHistory.groupName,
				'groupMemberStatusHistories', (
				SELECT JSON_ARRAYAGG(
					JSON_OBJECT(
            'groupMemberHistoryId', groupMemberStatusHistories.groupMemberHistoryId,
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
		FROM GroupMemberHistoryMasters AS groupMemberHistory WHERE groupMemberHistory.groupMemberHistoryMasterId = ChatMessage.groupMemberHistoryMasterId
	) AS groupMemberHistory,

    (
		SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'groupMemberId', groupMessageStatus.groupMemberId,
        'chatId', groupMessageStatus.chatId,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(groupMessageStatus.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isRead', groupMessageStatus.isRead,
        'groupMember', (
			SELECT JSON_OBJECT(
					'userId', groupMessageStatusGroupMember.userId,
					'groupMemberId', groupMessageStatusGroupMember.groupMemberId,
					'memberDetail', JSON_OBJECT(
						'userId', groupMessageStatusMemberDetail.userId,
						'firstName', groupMessageStatusMemberDetail.firstName,
						'lastName', groupMessageStatusMemberDetail.lastName,
						'profileImage', groupMessageStatusMemberDetail.profileImage
					)
				) FROM GroupMembers AS groupMessageStatusGroupMember
            LEFT JOIN Users AS groupMessageStatusMemberDetail
            ON groupMessageStatusMemberDetail.userId = groupMessageStatusGroupMember.userId
            WHERE groupMessageStatusGroupMember.groupMemberId = groupMessageStatus.groupMemberId
		))
        ) FROM GroupMessageStatuses AS groupMessageStatus WHERE groupMessageStatus.isRead = true AND groupMessageStatus.chatId = ChatMessage.chatId
    ) AS groupMessageStatus,

    (SELECT JSON_ARRAYAGG(JSON_OBJECT(
        'groupMemberId', groupMessageVisibleStatus.groupMemberId,
        'chatId', groupMessageVisibleStatus.chatId,
        'messageReadDate', DATE_FORMAT(CONVERT_TZ(groupMessageVisibleStatus.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'),
        'isRead', groupMessageVisibleStatus.isRead
    ))
    FROM GroupMessageStatuses AS groupMessageVisibleStatus 
    WHERE groupMessageVisibleStatus.chatId = ChatMessage.chatId 
    AND (
        (groupMessageVisibleStatus.groupMemberId = (SELECT groupMemberId
        FROM GroupMembers
        WHERE userId = :userId
        AND groupMasterId = :groupMasterId
        LIMIT 1) AND groupMessageVisibleStatus.isVisible = true) 
        OR ChatMessage.groupMemberId = (SELECT groupMemberId
        FROM GroupMembers
        WHERE userId = :userId
        AND groupMasterId = :groupMasterId
        LIMIT 1) AND ChatMessage.isVisibleToSender = 1
    ) 
    ) AS groupMessageVisibleStatus,

    (
        SELECT JSON_OBJECT(
            'chatId', replyMessage.chatId, 
            'companyId', replyMessage.companyId, 
            'senderId', replyMessage.senderId, 
            'receiverId', replyMessage.receiverId, 
            'groupMasterId', replyMessage.groupMasterId, 
            'groupMemberId', replyMessage.groupMemberId, 
            'groupMemberHistoryMasterId', replyMessage.groupMemberHistoryMasterId, 
            'uniqueId', replyMessage.uniqueId, 
            'replyTo', replyMessage.replyTo, 
            'contentType', replyMessage.contentType, 
            'fileName', replyMessage.fileName, 
            'type', replyMessage.type, 
            'message', replyMessage.message, 
            'isReactMessage', replyMessage.isReactMessage, 
            'isEdited', replyMessage.isEdited, 
            'isMessage', replyMessage.isMessage, 
            'isSend', replyMessage.isSend, 
            'isDeliver', replyMessage.isDeliver, 
            'isRead', replyMessage.isRead, 
            'messageReadDate', DATE_FORMAT(CONVERT_TZ(replyMessage.messageReadDate, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'), 
            'isVisibleToSender', replyMessage.isVisibleToSender, 
            'isVisibleToReceiver', replyMessage.isVisibleToReceiver, 
            'status', replyMessage.status, 
            'videoRecordingDuration', replyMessage.videoRecordingDuration, 
            'createdBy', replyMessage.createdBy, 
            'updatedBy', replyMessage.updatedBy, 
            'isOnlyEmojiFlag', replyMessage.isOnlyEmojiFlag, 
            'iForwardMessageId', replyMessage.iForwardMessageId, 
            'createdAt', DATE_FORMAT(CONVERT_TZ(replyMessage.createdAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'), 
            'updatedAt', DATE_FORMAT(CONVERT_TZ(replyMessage.updatedAt, @@session.time_zone, '+00:00'), '%Y-%m-%dT%H:%i:%s.000Z'), 
            'senderDetail', JSON_OBJECT(
                'userId', senderDetail.userId, 
                'firstName', senderDetail.firstName, 
                'lastName', senderDetail.lastName, 
                'profileImage', senderDetail.profileImage
            )
        )
        FROM ChatMessages AS replyMessage 
        LEFT OUTER JOIN Users AS senderDetail 
            ON replyMessage.senderId = senderDetail.userId 
        WHERE replyMessage.uniqueId = ChatMessage.replyTo
    ) AS replyMessage

FROM ChatMessages AS ChatMessage
LEFT OUTER JOIN Users AS senderDetail ON ChatMessage.senderId = senderDetail.userId 
WHERE ChatMessage.status = true 
AND ChatMessage.groupMasterId = :groupMasterId 
AND (
:lastMessageCreatedAt = '' OR
(ChatMessage.createdAt > :lastMessageCreatedAt)
) 
AND ChatMessage.companyId = :companyId 
AND (
        SELECT chatId FROM GroupMessageStatuses AS groupMessageVisibleStatus WHERE (
            (
                (groupMessageVisibleStatus.groupMemberId = (SELECT groupMemberId
    FROM GroupMembers
    WHERE userId = :userId
    AND groupMasterId = :groupMasterId
    LIMIT 1) AND groupMessageVisibleStatus.isVisible = true) 
                OR ChatMessage.groupMemberId = (SELECT groupMemberId
    FROM GroupMembers
    WHERE userId = :userId
    AND groupMasterId = :groupMasterId
    LIMIT 1) and ChatMessage.isVisibleToSender = 1
            )
            AND groupMessageVisibleStatus.chatId = ChatMessage.chatId)
            LIMIT 1
    ) IS NOT NULL
ORDER BY ChatMessage.createdAt ASC`;

    let result = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
        lastMessageCreatedAt: lastMessageCreatedAt ?? "",
        groupMasterId,
      },
      type: Sequelize.QueryTypes.SELECT,
      raw: true,
    });

    return res.status(200).json({
      status: 200,
      data: result,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ status: 500, message: "Internal server error", error: error });
  }
};

module.exports.getLastChatMessageByGroup = async (req, res) => {
  try {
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
        SELECT COUNT(*) 
        FROM GroupMessageStatuses AS GroupMessageStatus 
        WHERE GroupMessageStatus.chatId IN (
            SELECT chatId 
            FROM ChatMessages 
            WHERE ChatMessages.groupMasterId = GroupMaster.groupMasterId 
            AND ChatMessages.status = true AND ChatMessages.isMessage = true
        )
        AND GroupMessageStatus.isRead = false 
        AND GroupMessageStatus.groupMemberId = groupMembers.groupMemberId
      ) > 0
  ORDER BY 
      (favChat IS NOT NULL) DESC, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(lastMessage, '$.createdAt')), '1970-01-01T00:00:00.000Z') DESC, GroupMaster.groupMasterId DESC;`;

    let groups = await sequelize.query(query, {
      replacements: {
        userId,
        companyId,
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
