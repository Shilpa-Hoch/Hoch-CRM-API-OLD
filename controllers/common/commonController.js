const axios = require("axios");
const { addErrorHandling } = require("../../common/errorHandling");
const { Timezone, UploadScreenCaptureManual } = require("../../config/database");

module.exports.getBase64FromImgURL = async (req, res) => {
  try {
    const links = req?.body?.links;
    let result = [];
    for (const link of links) {
      // Fetch the image data from the URL
      const response = await axios.get(link, { responseType: "arraybuffer" });

      // Convert the image data to Base64
      const returnedB64 = Buffer.from(response.data).toString("base64");
      result.push(returnedB64);
    }

    return res.status(200).json({
      status: 200,
      message: "Success",
      data: result,
    });
  } catch (error) {
    console.log("Error while generating Base64 string from image URL: ", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({
      status: 500,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports.getAllTimeZone = async (req, res) => {
  try {
    const timeZones = await Timezone.findAll({ where: {} });
    return res.status(200).json({
      status: 200,
      message: "Success",
      data: timeZones,
    });
  } catch (error) {
    console.log("Error while generating Base64 string from image URL: ", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({
      status: 500,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports.uploadMultipleFiles = async (req, res) => {
  try {
    let result = [];
    if (req?.files?.multipleFiles?.length) {
      result = req?.files?.multipleFiles.map((data) => data.location);
    }

    return res.status(200).json({ status: 200, data: result });
  } catch (error) {
    console.error("Error in common controller for uploading multiple resume:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateScreenCaptureManual = async (req, res) => {
  try {
    let data = req.body;
    if (!data) {
      return res.status(400).send({ error: "All input are required" });
    }
    if (req?.files?.pdfManual?.length) {
      data.pdfManual = req?.files?.pdfManual[0].location;
    }
    data.updatedBy = data.createdBy = req?.user?.userId;

    const findUploadScreenCaptureManual = await UploadScreenCaptureManual.findOne({ where: { status: true } });

    if (findUploadScreenCaptureManual) {
      const updatedData = await UploadScreenCaptureManual.update(data, {
        where: {
          status: true,
        },
      });
    } else {
      const updatedData = await UploadScreenCaptureManual.create(data);
    }

    return res.status(200).json({ status: 200 });
  } catch (error) {
    console.error("Error update Screen Capture Manual", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getScreenCaptureManual = async (req, res) => {
  try {
    const findUploadScreenCaptureManual = await UploadScreenCaptureManual.findOne({ where: { status: true } });

    return res.status(200).json({ status: 200, data: findUploadScreenCaptureManual });
  } catch (error) {
    console.error("Error get Screen Capture Manual", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
