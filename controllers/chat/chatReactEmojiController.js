const { ChatReactEmoji, User, ChatMessage, GroupMaster, GroupMember } = require("../../config/database");

module.exports.createReactEmoji = async (data) => {
  try {
    data.createdBy = data.updatedBy = data?.senderId;

    // Check if the user already reacted with the same emoji
    let existingReaction = await ChatReactEmoji.findOne({
      where: {
        senderId: data?.senderId,
        uniqueId: data?.uniqueId,
        emoji: data?.emoji,
      },
    });

    let message;

    // Only create a new reaction if it doesn't already exist
    if (!existingReaction) {
      const newReactEmoji = await ChatReactEmoji.create(data);

      message = await ChatReactEmoji.findOne({
        where: {
          chatReactEmojiId: newReactEmoji?.chatReactEmojiId,
        },
        include: [
          {
            model: User,
            as: "senderDetail",
            attributes: ["userId", "firstName", "lastName", "profileImage"],
          },
        ],
      });

      message = message?.dataValues;
    } else {
      message = existingReaction?.dataValues;
    }

    // Add chat message details
    const chatMessage = await ChatMessage.findOne({
      where: { uniqueId: data?.uniqueId },
      include: [
        {
          model: GroupMaster,
          as: "groupMasterDetail",
          attributes: ["groupMasterId", "name", "status"],
        },
      ],
    });

    if (chatMessage) {
      message["chatMessage"] = chatMessage?.dataValues;
    }

    // Add group members if applicable
    if (data?.groupMasterId) {
      const groupMembers = await GroupMember.findAll({
        where: { groupMasterId: data?.groupMasterId },
      });

      message["groupMembers"] = groupMembers;
    }

    return message;
  } catch (error) {
    console.error("Error react emoji :", error);
    return { error: "Internal server error" };
  }
};

module.exports.removeReactEmoji = async (data) => {
  try {
    data.createdBy = data.updatedBy = data?.senderId;

    let message = await ChatReactEmoji.findOne({
      where: {
        senderId: data?.senderId,
        uniqueId: data?.uniqueId,
        emoji: data?.emoji,
      },
      include: [
        {
          model: User,
          as: "senderDetail",
          attributes: ["userId", "firstName", "lastName", "profileImage"], // Adjust attributes as per your User model
        },
      ],
    });

    await ChatReactEmoji.destroy({
      where: { chatReactEmojiId: message?.chatReactEmojiId },
    });

    message.dataValues["type"] = "remove";

    return message;
  } catch (error) {
    console.error("Error react emoji :", error);
    return { error: "Internal server error" };
  }
};
