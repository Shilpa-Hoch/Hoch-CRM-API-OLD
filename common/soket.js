const socketIo = require("socket.io");
const {
  createChatMessage,
  editMessage,
  deleteMessage,
  readMessage,
  readGroupMessage,
  unReadMessage,
  unReadGroupMessage,
  clearMemberChatConversation,
  clearGroupChatConversation,
  readUnReadMessage,
  readUnReadGroupMessage,
  getGroupMembers,
  updateUserLastSeen,
  updateUserOnlineStatus,
} = require("../controllers/chat/chatMessageController");

let io;

const AWS = require("aws-sdk");
const { validMimeTypes } = require("./checkFileType");
const { createReactEmoji, removeReactEmoji } = require("../controllers/chat/chatReactEmojiController");
const { createChatbotMessage, getTicketById } = require("../controllers/chat/chatbot/chatBotMessageController");
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: "ap-south-1",
});

const userSocketMap = {};
const uniqueSocketMap = {};

const initializeSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: process.env.APP_URL, // Replace with your client's URL
      methods: ["GET", "POST", "PUT"],
    },
    maxHttpBufferSize: 10e7,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  const users = new Map(); // Store active users temporarily

  io.on("connection", (socket) => {
    // Handle further socket events here

    // Listen for user login
    socket.on("user_online", async (userId) => {
      users.set(userId, socket.id);
      // Notify other users that this user is online
      await updateUserOnlineStatus(userId);
      // console.log("user online", userId);
      io.emit("update_user_online_status", { userId, isOnline: true });
    });

    // When a user joins, store their socket ID with their user ID
    socket.on("register_user", (userId) => {
      userSocketMap[userId] = socket.id;
    });

    socket.on("register_message", (uId) => {
      uniqueSocketMap[uId] = socket.id;
    });

    socket.on("join_room", (data) => {
      if (data?.groupMasterId) {
        socket.join(data.groupMasterId);
      }
    });

    socket.on("chat_message", async (data) => {
      try {
        const { receiverId, senderId } = data;

        if (data?.receiverId) {
          const receiverSocketId = userSocketMap[receiverId];
          const senderSocketId = userSocketMap[senderId];
          const savedMessage = await createChatMessage(data);

          io.emit("lastMessageCount", savedMessage);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("chat_message", savedMessage);
          }
          if (senderSocketId) {
            io.to(senderSocketId).emit("chat_message", savedMessage);
          }
        }

        if (data?.groupMasterId) {
          const savedMessage = await createChatMessage(data);
          io.emit("lastMessageCount", savedMessage);
          // Send the message to the group

          io.to(data.groupMasterId).emit("chat_message", savedMessage);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("clear_member_chat", async (msgData) => {
      try {
        const { userId, authUserId } = msgData;
        const senderSocketId = userSocketMap[authUserId];

        // clear chat conversation
        const deleted = await clearMemberChatConversation(userId, authUserId);
        io.to(senderSocketId).emit("cleared_member_chat", {
          deleted,
          authUserId,
        });
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("clear_group_chat", async (msgData) => {
      try {
        const { groupMasterId, authUserId } = msgData;

        // clear chat conversation
        const deleted = await clearGroupChatConversation(groupMasterId, authUserId);
        io.to(groupMasterId).emit("cleared_group_chat", {
          deleted,
          authUserId,
          groupMasterId,
        });
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("message_read", async (msgData) => {
      try {
        const { senderId, receiverId } = msgData;
        // Update the isRead field in the database for the specified message
        const messageUpdated = await readMessage(senderId, receiverId);
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });
    socket.on("ontime_read_message", async (msgData) => {
      try {
        const { senderId, receiverId } = msgData;
        // Update the isRead field in the database for the specified message
        const messageUpdated = await readMessage(senderId, receiverId);
        // io.emit("read_msg", messageUpdated);
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });
    socket.on("message_unread", async (msgData) => {
      try {
        const { senderId, receiverId, chatId } = msgData;

        // Update the isRead field in the database for the specified message
        unReadMessage(senderId, receiverId, chatId);
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("read_unread_message", async (msgData) => {
      try {
        const { senderId, receiverId, chatId } = msgData;

        if (users.has(receiverId)) {
          // Update the isRead field in the database for the specified message
          const messageUpdated = await readUnReadMessage(senderId, receiverId, chatId);
          io.emit("read_msg", messageUpdated);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("group_message_read", async (msgData) => {
      try {
        const { groupMasterId, receiverId } = msgData;
        // console.log("group_message_read", msgData);
        // Update the isRead field in the database for the specified message
        readGroupMessage(groupMasterId, receiverId);
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("remove_group_member", async (data) => {
      try {
        io.to(data.groupMasterId).emit("remove_group_member", data);
        if (data?.memberId?.length > 0) {
          data?.memberId?.forEach((member) => {
            if (member) {
              const receiverSocketId = userSocketMap[member];
              io.to(receiverSocketId).emit("after_group_delete", data);
            }
          });
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("group_message_unread", async (msgData) => {
      try {
        const { groupMasterId, receiverId, chatId } = msgData;

        // Update the isRead field in the database for the specified message
        unReadGroupMessage(groupMasterId, receiverId, chatId);
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("read_unread_group_message", async (msgData) => {
      try {
        const { groupMasterId, receiverId, chatId } = msgData;

        // Update the isRead field in the database for the specified message
        if (groupMasterId) {
          const messageUpdated = await readUnReadGroupMessage(groupMasterId, receiverId, chatId);
          io.emit("after_read_group_msg", messageUpdated);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("typing", async (data) => {
      try {
        const { receiverId } = data;

        if (data?.receiverId) {
          const receiverSocketId = userSocketMap[receiverId];

          if (receiverSocketId) {
            io.to(receiverSocketId).emit("typing", data);
          }
        }

        if (data?.groupMasterId) {
          // Send the message to the group
          const groupMembers = await getGroupMembers(data);
          if (groupMembers.length > 0) {
            groupMembers.forEach((member) => {
              if (member) {
                const receiverSocketId = userSocketMap[member];
                io.to(receiverSocketId).emit("typing", data);
              }
            });
          }

          io.to(data.groupMasterId).emit("typing", data);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    // =================== send media =======================
    // DELETE THIS AFTER TESTING
    // socket.on("media_message", async (data) => {
    //   try {
    //     let { fileData, fileName, contentType } = data;

    //     if (!validMimeTypes.includes(contentType)) {
    //       console.error("Invalid file type. Only images are allowed.");
    //       socket.emit("error", {
    //         message: "Invalid file type. Only images are allowed.",
    //       });
    //       return;
    //     }

    //     if (!(await createFolder(process.env.AWS_BUCKET_NAME, "./chat"))) {
    //       // If folder creation fails, return an error
    //       console.log("Error creating folder in S3", uploadPath);
    //       return;
    //     }
    //     let base64Data = fileData.replace(
    //       /^data:(image|video|application|audio)\/\w+;base64,/,
    //       ""
    //     );
    //     let buf = Buffer.from(base64Data, "base64");
    //     uploadPath = `chat`;

    //     const params = {
    //       Bucket: process.env.AWS_BUCKET_NAME,
    //       Key: uploadPath + "/" + fileName, // Example key format
    //       Body: buf,
    //       ContentType: contentType,
    //       ACL: "public-read",
    //     };

    //     s3.upload(params, async (err, val) => {
    //       data["message"] = val.Location;

    //       if (data?.receiverId) {
    //         const receiverSocketId = userSocketMap[data.receiverId];

    //         const savedMessage = await createChatMessage(data);
    //         io.emit("lastMessageCount", savedMessage);
    //         if (receiverSocketId) {
    //           io.to(receiverSocketId).emit("chat_message", savedMessage);
    //         }
    //       }

    //       if (data?.groupMasterId) {
    //         const savedMessage = await createChatMessage(data);
    //         io.emit("lastMessageCount", savedMessage);
    //         // Send the message to the group
    //         io.to(data.groupMasterId).emit("chat_message", savedMessage);
    //       }
    //     });
    //   } catch (error) {
    //     // Handle any errors
    //     console.error("Error:", error);
    //   }
    // });

    socket.on("media_message", async (data) => {
      try {
        const { transactionId, text, mediaFiles, receiverId, groupMasterId, companyId, isMessage, replyTo, isEdited, isOnlyEmojiFlag, senderId, uniqueId } = data;

        const processedMessages = [];

        if (data?.isImageMulti) {
          //Multiple File into single message
          const filePaths = [];

          for (const file of mediaFiles) {
            const { fileData, fileName, contentType, videoRecordingDuration } = file;

            // const base64Data = fileData.replace(
            //   /^data:(image|video|application|audio|application\/x-rar-compressed)\/\w+;base64,/,
            //   ""
            // );
            const base64Data = fileData.replace(/^data:.*?;base64,/, "");
            const buf = Buffer.from(base64Data, "base64");
            const uploadPath = `chat`;

            if (validMimeTypes.includes(contentType)) {
              const params = {
                Bucket: process.env.AWS_BUCKET_NAME,
                Key: `${uploadPath}/${Date.now().toString()}-${fileName}`,
                Body: buf,
                ContentType: contentType,
                ACL: "public-read",
              };

              const uploadPromise = new Promise((resolve, reject) => {
                s3.upload(params, async (err, val) => {
                  if (err) {
                    console.error(`Error uploading ${fileName}`, err);
                    reject(err);
                  } else {
                    filePaths.push(val.Location); // Push the file path to the array
                    resolve(val.Location);
                  }
                });
              });

              await uploadPromise;
            }
          }

          if (filePaths.length > 0) {
            const combinedFilePaths = filePaths.join(", ");
            const savedMessage = await createChatMessage({
              transactionId,
              senderId: data.senderId,
              receiverId,
              groupMasterId,
              message: combinedFilePaths,
              type: "media",
              contentType: filePaths?.length > 1 ? "multiple" : mediaFiles?.[0]?.contentType,
              fileName: filePaths?.length > 1 ? "multiple_files" : mediaFiles?.[0]?.fileName,
              companyId: companyId,
              uniqueId: uniqueId,
              isMessage: isMessage,
              replyTo: replyTo,
            });

            processedMessages.push(savedMessage);
          }
        } else {
          // Process media files
          for (const file of mediaFiles) {
            const { fileData, fileName, contentType, videoRecordingDuration, uniqueId } = file;

            // const base64Data = fileData.replace(
            //   /^data:(image|video|application|audio|application\/x-rar-compressed)\/\w+;base64,/,
            //   ""
            // );
            const base64Data = fileData.replace(/^data:.*?;base64,/, "");
            const buf = Buffer.from(base64Data, "base64");
            const uploadPath = `chat`;

            if (validMimeTypes.includes(contentType)) {
              const params = {
                Bucket: process.env.AWS_BUCKET_NAME,
                Key: `${uploadPath}/${Date.now().toString()}-${fileName}`,
                Body: buf,
                ContentType: contentType,
                ACL: "public-read",
              };

              const uploadPromise = new Promise((resolve, reject) => {
                s3.upload(params, async (err, val) => {
                  if (err) {
                    console.error(`Error uploading ${fileName}`, err);
                    reject(err);
                  } else {
                    data["message"] = val.Location;
                    const savedMessage = await createChatMessage({
                      transactionId,
                      senderId: data.senderId,
                      receiverId,
                      groupMasterId,
                      message: val.Location, // Media URL
                      type: "media",
                      contentType,
                      fileName,
                      companyId: companyId,
                      uniqueId: uniqueId,
                      isMessage: isMessage,
                      replyTo: replyTo,
                      videoRecordingDuration: videoRecordingDuration,
                    });
                    processedMessages.push(savedMessage);
                    resolve(savedMessage);
                  }
                });
              });

              await uploadPromise;
            }
          }
        }

        // Save the text message, if provided
        if (text || replyTo) {
          let textMessage = "";
          if (isEdited) {
            textMessage = await editMessage({
              transactionId,
              senderId: data.senderId,
              receiverId,
              groupMasterId,
              message: text, // Text content
              type: "text",
              companyId: data?.companyId,
              uniqueId: data?.msgUniqueId,
              isMessage: isMessage,
              replyTo: replyTo,
              isEdited: true,
              isOnlyEmojiFlag: isOnlyEmojiFlag,
            });
          } else {
            textMessage = await createChatMessage({
              transactionId,
              senderId: data.senderId,
              receiverId,
              groupMasterId,
              message: text, // Text content
              type: "text",
              companyId: data?.companyId,
              uniqueId: data?.msgUniqueId,
              isMessage: isMessage,
              replyTo: replyTo,
              isOnlyEmojiFlag: isOnlyEmojiFlag,
            });
          }
          processedMessages.push(textMessage);
        }

        // Emit the last message after processing both text and media
        const lastMessage = processedMessages[processedMessages.length - 1];
        io.emit("lastMessageCount", processedMessages);

        if (receiverId) {
          const receiverSocketId = userSocketMap[receiverId];
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("chat_message", processedMessages);
          }
        }
        if (senderId) {
          const senderSocketId = userSocketMap[senderId];
          if (senderSocketId) {
            io.to(senderSocketId).emit("chat_message", processedMessages);
          }
        }

        if (groupMasterId) {
          io.to(groupMasterId).emit("chat_message", processedMessages);
        }
      } catch (error) {
        console.error("Error processing media and text message:", error);
      }
    });

    socket.on("react_emoji", async (data) => {
      try {
        const { receiverId } = data;
        let savedMessage;
        if (data?.type === "remove") {
          savedMessage = await removeReactEmoji(data);
        } else {
          savedMessage = await createReactEmoji(data);
        }

        if (data?.receiverId) {
          const receiverSocketId = userSocketMap[receiverId];
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("react_emoji", savedMessage);
          }
        }

        // Handle group message reactions
        if (data?.groupMasterId) {
          // Get all group members (including the group master)
          const groupMembers = await getGroupMembers(data);

          // Create a Set of unique member IDs to prevent duplicates
          const notifiedMembers = new Set();

          // Add group master to the notified members set
          if (data.groupMasterId) {
            notifiedMembers.add(data.groupMasterId);
          }

          // Add all group members to the set
          if (groupMembers.length > 0) {
            groupMembers.forEach((member) => {
              if (member) {
                notifiedMembers.add(member);
              }
            });
          }

          // Send the notification to each unique member only once
          notifiedMembers.forEach((memberId) => {
            const memberSocketId = userSocketMap[memberId];
            if (memberSocketId) {
              io.to(memberSocketId).emit("react_emoji", savedMessage);
            }
          });
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("edit_message", async (data) => {
      try {
        const { receiverId } = data;

        const savedMessage = await editMessage(data);
        io.emit("lastMessageCount", savedMessage);
        if (data?.receiverId) {
          const receiverSocketId = userSocketMap[receiverId];

          if (receiverSocketId) {
            io.to(receiverSocketId).emit("edit_message", savedMessage);
          }
        }

        if (data?.groupMasterId) {
          // Send the message to the group
          io.to(data.groupMasterId).emit("edit_message", savedMessage);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("delete_message", async (data) => {
      try {
        const { receiverId, senderId } = data;

        const savedMessage = await deleteMessage(data);

        if (data?.receiverId || senderId) {
          const receiverSocketId = userSocketMap[receiverId];
          const senderSocketId = userSocketMap[senderId];
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("delete_message", savedMessage);
          }
          if (senderSocketId) {
            io.to(senderSocketId).emit("delete_message", savedMessage);
          }
          // io.emit("delete_message", savedMessage);
        }

        if (data?.groupMasterId) {
          // Send the message to the group
          io.emit("delete_message_group", savedMessage);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("user_offline", async (userId) => {
      if (users.has(userId)) {
        users.delete(userId);
        const lastSeen = new Date();

        // Update last seen in the database
        await updateUserLastSeen(userId, lastSeen);
        // console.log("user offline", userId);
        // Notify other users that this user is offline
        io.emit("update_user_online_status", {
          userId,
          isOnline: false,
          lastSeen,
        });
      }
    });

    // Handle user disconnection
    socket.on("disconnect", async (reason) => {
      const userId = [...users.entries()].find(([id, sid]) => sid === socket.id)?.[0];

      if (userId) {
        users.delete(userId);

        // Update the user's last seen timestamp in the database
        const lastSeen = new Date();
        await updateUserLastSeen(userId, lastSeen);
        // Notify other users that this user is offline
        // console.log("user disconnected", userId);
        io.emit("update_user_online_status", {
          userId,
          isOnline: false,
          lastSeen,
        });
      }
      for (let userId in userSocketMap) {
        if (userSocketMap[userId] === socket.id) {
          delete userSocketMap[userId];
          break;
        }
      }
      // console.log("reason:", reason);

      // console.log("A user disconnected:", socket.id);
    });

    // Update Group Detail
    socket.on("update_group_detail", async (data) => {
      try {
        io.to(data.groupMasterId).emit("group_detail_updated", data);
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    // chatbot socket

    socket.on("join_chatbot_room", (data) => {
      if (data?.iTicketId) {
        socket.join(data.iTicketId);
      }
    });

    socket.on("chatbot_ticket_status_update", async (data) => {
      try {
        if (data?.iTicketId) {
          const getTicketRes = await getTicketById(data);

          io.to(data.iTicketId).emit("chatbot_ticket_status_update", getTicketRes);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("chatbot_message", async (data) => {
      try {
        const { receiverId, senderId } = data;
        if (data?.iTicketId) {
          const savedMessage = await createChatbotMessage(data);

          io.to(data.iTicketId).emit("chatbot_message", savedMessage);
        }
      } catch (error) {
        // Handle any errors
        console.error("Error:", error);
      }
    });

    socket.on("chatbot_media_message", async (data) => {
      try {
        const { transactionId, text, receiverId, iTicketId, companyId, fileData, fileName, fileContentType, uniqueId, senderId } = data;

        const processedMessages = [];

        const base64Data = fileData.replace(/^data:(image|video|application|audio|application\/x-rar-compressed)\/\w+;base64,/, "");
        const buf = Buffer.from(base64Data, "base64");
        const uploadPath = `chat`;

        if (validMimeTypes.includes(fileContentType)) {
          const params = {
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: `${uploadPath}/${Date.now().toString()}-${fileName}`,
            Body: buf,
            ContentType: fileContentType,
            ACL: "public-read",
          };

          const uploadPromise = new Promise((resolve, reject) => {
            s3.upload(params, async (err, val) => {
              if (err) {
                console.error(`Error uploading ${fileName}`, err);
                reject(err);
              } else {
                data["message"] = val.Location;
                const savedMessage = await createChatbotMessage({
                  senderId: data.senderId,
                  receiverId,
                  iTicketId,
                  message: val.Location, // Media URL
                  contentType: "media",
                  fileContentType: fileContentType,
                  fileName,
                  companyId: companyId,
                  uniqueId: uniqueId,
                });
                processedMessages.push(savedMessage);
                resolve(savedMessage);
              }
            });
          });

          await uploadPromise;
          if (iTicketId) {
            io.to(iTicketId).emit("chatbot_message", processedMessages);
          }
        }
      } catch (error) {
        console.error("Error processing media and text message:", error);
      }
    });
  });
};

const getIo = () => {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
};

module.exports = { initializeSocket, getIo };
