const { paginate } = require("../../common/pagination");
const { ScreenCapture, User, LoginHistory, Company } = require("../../config/database");
const screenshot = require("screenshot-desktop");
const { Readable } = require("stream");
const AWS = require("aws-sdk");
const os = require("os");
const moment = require("moment");
const { Op } = require("sequelize");
const { sendMail } = require("../../common/sendMail");
const { addErrorHandling } = require("../../common/errorHandling");

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: "ap-south-1",
});

module.exports.checkScreenShot = async () => {
  const companyId = 1;

  const userDetails = await LoginHistory.findAll({
    where: {
      companyId: companyId,
      createdAt: {
        [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0)), // Today's login history
      },
      fromScreenCapture: true,
    },
  });

  const companyDetail = await Company.findOne({
    where: { companyId: companyId },
  });

  const scCheckInterval = (companyDetail.scTimeInHr * 60 + companyDetail.scTimeInMin) * 60000;

  const empAlertInterval = (companyDetail.empAlertTimeInHr * 60 + companyDetail.empAlertTimeInMin) * 60000;

  const adminAlertInterval = (companyDetail.adminAlertTimeInHr * 60 + companyDetail.adminAlertTimeInMin) * 60000;

  // setInterval(async () => {
  //   console.log("in set interval");
  //   await checkUserScreenShot(userDetails, companyDetail);
  // }, scCheckInterval);

  if (companyDetail?.isSendEmployeeSCNotification) {
    setInterval(async () => {
      console.log("in set interval");
      await checkUserScreenShot(userDetails, companyDetail, companyId);
    }, empAlertInterval);
  }

  if (companyDetail?.isSendAdminSCNotification) {
    setInterval(async () => {
      console.log("in set interval");
      await checkUserScreenShot(userDetails, companyDetail, true);
    }, adminAlertInterval);
  }

  // setTimeout(async () => {
  //   await sendAlertNotification(userDetails, companyDetail);
  // }, empAlertInterval);
};

const checkUserScreenShot = async (userDetails, companyDetail, forAdmin = false) => {
  const currentTime = new Date();

  for (const user of userDetails) {
    const screenCapture = await ScreenCapture.findOne({
      where: {
        userId: user.userId,
        createdAt: {
          [Op.gte]: new Date(currentTime - (companyDetail.scTimeInHr * 60 + companyDetail.scTimeInMin) * 60000),
        },
      },
    });

    if (!screenCapture) {
      console.log("screenCapture in if ", user.userId);
      // No screenshot found within the scTime
      await sendAlertNotification(user, companyDetail, forAdmin);
    }
  }
};

const sendAlertNotification = async (userDetails, companyDetail, forAdmin) => {
  const adminEmail = await User.findOne({
    where: { companyId: companyDetail?.companyId, isAdmin: true },
  });
  for (const user of userDetails) {
    const userDetail = await User.findOne({ where: { userId: user.userId } });
    const text = `Oops! It looks like your screen capturing has stopped. Please log in again or reach out to the Super admin if you need help.`;

    if (forAdmin) {
      await sendMail(adminEmail, "Screenshot Notification", text);
    } else {
      await sendMail(userDetail.email, "Screenshot Notification", text);
    }
  }
};

module.exports.getScreenShots = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "screenShotId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    const selectedDate = req?.query?.selectedDate;
    let order = [sort, sortOrder];

    const authUser = req?.user;
    let query = {
      status: true,
      createdAt: {
        [Op.gte]: selectedDate, // Greater than or equal to selected date
        [Op.lt]: moment(selectedDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      },
      companyId: req?.user?.companyId,
    };

    if (!authUser?.isAdmin) {
      query["userId"] = authUser.userId;
    } else {
      query["userId"] = req?.query?.userId;
    }

    const screenShots = await ScreenCapture.findAndCountAll({
      distinct: true,
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...screenShots?.rows],
      count: screenShots?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getScreenShotsForDelete = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "screenShotId";
    const sortOrder = req?.query?.sortOrder || "ASC";

    const userIds = req?.query?.userIds ? req.query.userIds.split(",") : null; // Handle multiple userIds

    let order = [sort, sortOrder];

    const fromDate = req?.query?.fromDate;
    const toDate = req?.query?.toDate;

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (fromDate && toDate) {
      query["createdAt"] = {
        [Op.gte]: fromDate, // Greater than or equal to selected date
        [Op.lt]: moment(toDate).add(1, "day").format("YYYY-MM-DD"), // Less than next day
      };
    }

    if (userIds && userIds.length > 0) {
      // If userIds provided, filter by multiple userIds
      query["userId"] = { [Op.in]: userIds };
    }

    const screenShots = await ScreenCapture.findAll({
      distinct: true,
      where: query,
      include: [
        {
          model: User,
          as: "userDetail",
          attributes: ["firstName", "lastName"],
        },
      ],
      order: [order],
    });

    return res.status(200).json({
      status: 200,
      data: screenShots,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Function to extract the file key from the URL and delete the file
module.exports.deleteFileFromS3ByUrl = async (fileUrls) => {
  const bucketName = "hoch-crm"; // Your S3 bucket name

  // Extract file keys from URLs
  const objectsToDelete = fileUrls.map((fileUrl) => {
    const urlParts = fileUrl.split(`${bucketName}.s3.amazonaws.com/`);
    return { Key: urlParts[1] }; // Object format required for deleteObjects
  });

  const params = {
    Bucket: bucketName,
    Delete: {
      Objects: objectsToDelete, // Array of objects with Keys
      Quiet: false, // Set to true to suppress individual result details
    },
  };

  try {
    const data = await s3.deleteObjects(params).promise();
    console.log("Files deleted successfully:", data.Deleted);
  } catch (err) {
    console.error("Error deleting files:", err);
  }
};

module.exports.getScreenShotPrevNext = async (req, res) => {
  try {
    const screenshotId = req.params.id;
    const select = req.query.select;
    let order;

    if (select === "prev") {
      order = [["createdAt", "DESC"]]; // Order by createdAt in descending order for previous
    } else if (select === "next") {
      order = [["createdAt", "ASC"]]; // Order by createdAt in ascending order for next
    } else {
      return res.status(400).json({ error: "Invalid select value" });
    }

    const screenshot = await ScreenCapture.findOne({
      where: {
        screenshotId: screenshotId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (!screenshot) {
      return res.status(404).json({ error: "Screenshot not found" });
    }

    const query = {
      status: true,
      userId: screenshot?.userId,
      createdAt: {
        [select === "prev" ? Op.lt : Op.gt]: screenshot.createdAt, // Use lt for prev and gt for next
      },
      companyId: req?.user?.companyId,
    };

    const totalCount = await ScreenCapture.count({
      where: query,
      order,
      companyId: req?.user?.companyId,
    });

    const totalScreenShotCount = await ScreenCapture.count({
      where: {
        status: true,
        userId: screenshot?.userId,
        companyId: req?.user?.companyId,
      },
    });

    const prevNextScreenshot = await ScreenCapture.findOne({
      where: query,
      order,
    });

    return res.status(200).json({
      status: 200,
      data: {
        ...prevNextScreenshot?.dataValues,
        totalCount: totalCount - 1,
        totalScreenShotCount: totalScreenShotCount,
      },
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// store image in s3
module.exports.createScreenShotS3 = async (req, res) => {
  try {
    const interfaces = os.networkInterfaces();
    let ipv4Address;

    // Iterate over network interfaces
    Object.keys(interfaces).forEach((interfaceName) => {
      interfaces[interfaceName].forEach((interfaceInfo) => {
        // Filter IPv4 addresses
        if (interfaceInfo.family === "IPv4" && !interfaceInfo.internal) {
          ipv4Address = interfaceInfo.address;
        }
      });
    });

    // Employee name and date
    const employeeName = req.user.firstName; // Assuming you receive employee name in the request
    const currentDate = new Date().toISOString().slice(0, 10); // Current date in YYYY-MM-DD format

    // File path for the screenshot in S3
    const screenshotFileName = `${employeeName}_${req?.user?.userId}_${Date.now().toString()}.png`;

    let uploadPath = `${employeeName}`;
    if (!(await this.createFolder(process.env.AWS_BUCKET_NAME, "./" + uploadPath))) {
      // If folder creation fails, return an error
      console.log("Error creating folder in S3", uploadPath);
      return;
    }

    uploadPath = `${employeeName}/${currentDate}`;

    if (!(await this.createFolder(process.env.AWS_BUCKET_NAME, "./" + uploadPath))) {
      // If folder creation fails, return an error
      console.log("Error creating folder in S3", uploadPath);
      return;
    }

    const img = await screenshot({ format: "png" });

    // Check if the folder exists, if not, create it

    // console.log("img : ", img.toString("base64"));

    const screenshotStream = new Readable();
    screenshotStream.push(img);
    screenshotStream.push(null);

    // Upload screenshot to S3
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: uploadPath + "/" + screenshotFileName, // Example key format
      Body: screenshotStream,
      ContentType: "image/png",
      ACL: "public-read",
    };

    s3.upload(params, async (err, data) => {
      if (err) {
        console.error("Error uploading to S3:", err);
        res.status(500).send({ error: "Failed to upload screenshot to S3" });
      } else {
        const dataObj = {
          fileName: screenshotFileName,
          userId: req?.user?.userId,
          fileUrl: data.Location,
          from: "web",
          ipv4Address: ipv4Address,
          createdBy: req?.user?.userId,
          updatedBy: req?.user?.userId,
          companyId: req?.user?.companyId,
        };

        const newScreenShot = await ScreenCapture.create(dataObj);
        return res.status(200).json({ status: 200, data: newScreenShot });
      }
    });
  } catch (error) {
    console.error("Screenshot Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// module.exports.createScreenShot = async (req, res) => {
//   try {
//     console.log("first  call Screen shot API");
//     // Employee name and date
//     const employeeName = req.user.firstName; // Assuming you receive employee name in the request
//     const currentDate = new Date().toISOString().slice(0, 10); // Current date in YYYY-MM-DD format

//     // Directory paths
//     const employeeDir = `./uploads/${employeeName}/`;
//     const dateDir = `./uploads/${employeeName}/${currentDate}/`;

//     // Create directories if they don't exist
//     if (!fs.existsSync(employeeDir)) {
//       fs.mkdirSync(employeeDir);
//     }
//     if (!fs.existsSync(dateDir)) {
//       fs.mkdirSync(dateDir);
//     }

//     // File path for the screenshot
//     const screenshotFileName = `${employeeName}_${
//       req?.user?.userId
//     }_${Date.now().toString()}.png`;
//     const screenshotFilePath = path.join(dateDir, screenshotFileName);

//     const img = await screenshot({ format: "png" });

//     // Write the screenshot to the local file
//     fs.writeFileSync(screenshotFilePath, img);

//     console.log("Screenshot saved locally:", screenshotFilePath);

//     // Prepare response data
//     // const responseData = {
//     //   fileName: screenshotFileName,
//     //   filePath: screenshotFilePath.replace(__dirname, ""), // Adjust path for response
//     // };

//     const dataObj = {
//       fileName: screenshotFileName,
//       userId: req?.user?.userId,
//       fileUrl: screenshotFilePath.replace(__dirname, ""),
//       createdBy: req?.user?.userId,
//       updatedBy: req?.user?.userId,
//     };

//     const newScreenShot = await ScreenCapture.create(dataObj);
//     return res.status(200).json({ status: 200, data: newScreenShot });
//   } catch (error) {
//     console.error("Screenshot Error:", error);
// let newErr = addErrorHandling(req, error);
//     return res.status(500).json({ error: "Internal server error" });
//   }
// };

module.exports.createScreenShotFromService = async (req, res) => {
  const userId = req?.params?.id;
  const companyId = req?.params?.companyId;
  try {
    // console.log("req : ", req?.body);
    // Convert JSON object to Buffer
    const receivedBuffer = jsonToBuffer(req?.body?.img);

    const user = await User.findByPk(userId);

    // Employee name and date
    const employeeName = user.firstName; // Assuming you receive employee name in the request
    const currentDate = new Date().toISOString().slice(0, 10); // Current date in YYYY-MM-DD format

    // File path for the screenshot in S3
    const screenshotFileName = `${employeeName}_${userId}_${Date.now().toString()}.png`;

    let uploadPath = `${employeeName}`;
    if (!(await this.createFolder(process.env.AWS_BUCKET_NAME, "./" + uploadPath))) {
      // If folder creation fails, return an error
      console.log("Error creating folder in S3", uploadPath);
      return;
    }

    uploadPath = `${employeeName}/${currentDate}`;

    if (!(await this.createFolder(process.env.AWS_BUCKET_NAME, "./" + uploadPath))) {
      // If folder creation fails, return an error
      console.log("Error creating folder in S3", uploadPath);
      return;
    }

    const screenshotStream = new Readable();
    screenshotStream.push(receivedBuffer);
    screenshotStream.push(null);

    // Upload screenshot to S3
    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: uploadPath + "/" + screenshotFileName, // Example key format
      Body: screenshotStream,
      ContentType: "image/png",
      ACL: "public-read",
    };

    s3.upload(params, async (err, data) => {
      if (err) {
        console.error("Error uploading to S3:", err);
        res.status(500).send({ error: "Failed to upload screenshot to S3" });
      } else {
        const dataObj = {
          fileName: screenshotFileName,
          userId: userId,
          fileUrl: data.Location,
          from: "service",
          ipv4Address: req?.body?.ipv4Address,
          createdBy: userId,
          updatedBy: userId,
          companyId: companyId,
        };

        const newScreenShot = await ScreenCapture.create(dataObj);
        return res.status(200).json({ status: 200, data: newScreenShot });
      }
    });
  } catch (error) {
    console.error("Screenshot Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const jsonToBuffer = (json) => {
  if (json.type === "Buffer" && Array.isArray(json.data)) {
    return Buffer.from(json.data);
  } else {
    throw new Error("Invalid JSON object");
  }
};

// Function to create a folder in S3
module.exports.createFolder = async (bucket, folderPath) => {
  const params = {
    Bucket: bucket,
    Key: folderPath,
    Body: "",
    ACL: "public-read",
  };

  try {
    await s3.upload(params).promise();
    // console.log("Folder created:", folderPath);
    return true;
  } catch (err) {
    console.error("Error creating folder:", folderPath, err);
    return false;
  }
};

module.exports.deleteScreenShot = async (req, res) => {
  const screenShotId = req.params.id;
  try {
    const screenShot = await ScreenCapture.findByPk(screenShotId);
    if (!screenShot) {
      return res.status(404).json({ error: "ScreenCapture not found" });
    }
    const updatedScreenShot = await ScreenCapture.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          screenShotId: screenShotId,
        },
      }
    ).then(() => {
      return ScreenCapture.findByPk(screenShotId);
    });
    return res.status(200).json({ status: 200, data: updatedScreenShot });
  } catch (error) {
    console.error("Error delete screen shot:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteMultipleScreenShot = async (req, res) => {
  const screenShotIds = req.body.screenShotIds;
  try {
    const screenShots = await ScreenCapture.findAll({
      where: { screenShotId: screenShotIds, status: true },
    });

    const updatedScreenShot = await ScreenCapture.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          screenShotId: screenShotIds,
          status: true,
        },
      }
    );

    // const fileUrls = screenShots?.map((val) => val?.fileUrl);

    // await this.deleteFileFromS3ByUrl(fileUrls);
    return res.status(200).json({ status: 200, data: updatedScreenShot });
  } catch (error) {
    console.error("Error delete screen shot:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
