const AWS = require("aws-sdk");
const multer = require("multer");
const multerS3 = require("multer-s3");
const path = require("path");

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY,
  region: "ap-south-1", // Change to your desired region
});

const s3 = new AWS.S3({
  httpOptions: {
    timeout: 900000, // 15 minutes (900000ms)
    connectTimeout: 30000, // 30 seconds
  },
});

const storageEngine = multerS3({
  s3: s3,
  bucket: process.env.AWS_BUCKET_NAME,
  acl: "public-read",
  contentType: multerS3.AUTO_CONTENT_TYPE,
  key: (req, file, cb) => {
    const extension = path.extname(file.originalname);
    const filename = `${Date.now().toString()}-${Math.random().toString(36).substring(7)}${extension}`;
    cb(null, filename);
  },
});

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype == "image/jpeg" ||
    file.mimetype == "image/jpg" ||
    file.mimetype == "image/svg" ||
    file.mimetype == "image/svg+xml" ||
    file.mimetype == "image/png" ||
    file.mimetype == "application/pdf" ||
    file.mimetype == "application/msword" ||
    file.mimetype == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.mimetype == "application/msword" ||
    file.mimetype == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    file.mimetype == "application/vnd.ms-excel" ||
    file.mimetype == "video/mp4" ||
    file.mimetype == "video/x-matroska" ||
    file.mimetype == "video/quicktime" ||
    file.mimetype == "video/x-ms-wmv" ||
    file.mimetype == "audio/mp4" ||
    file.mimetype == "audio/ogg" ||
    file.mimetype == "audio/wave" ||
    file.mimetype == "audio/mpeg" ||
    file.mimetype == "application/zip" ||
    file.mimetype == "application/x-rar-compressed" ||
    file.mimetype == "application/java-archive" ||
    file.mimetype == "application/octet-stream" ||
    file.mimetype == ""
  ) {
    cb(null, true);
  } else {
    console.log("file : ", file);
    // cb(null, false);
    cb(new Error("Unsupported file type"), false);
  }
};

const employeeProfile = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([
  { name: "profileImage", maxCount: 1 },
  { name: "bankDocument", maxCount: 1 },
  { name: "adharCardFront", maxCount: 1 },
  { name: "adharCardBack", maxCount: 1 },
  { name: "certificate", maxCount: 1 },

  { name: `certificate_0`, maxCount: 1 },
  { name: `certificate_1`, maxCount: 1 },
  { name: `certificate_2`, maxCount: 1 },
  { name: `certificate_3`, maxCount: 1 },
  { name: `certificate_4`, maxCount: 1 },
  { name: `certificate_5`, maxCount: 1 },
  { name: `certificate_6`, maxCount: 1 },
  { name: `certificate_7`, maxCount: 1 },
  { name: `certificate_8`, maxCount: 1 },
  { name: `certificate_9`, maxCount: 1 },
  { name: `certificate_10`, maxCount: 1 },
  { name: `certificate_11`, maxCount: 1 },
  { name: `certificate_12`, maxCount: 1 },
  { name: `certificate_13`, maxCount: 1 },
  { name: `certificate_14`, maxCount: 1 },
  { name: `certificate_15`, maxCount: 1 },
  { name: `certificate_16`, maxCount: 1 },
  { name: `certificate_17`, maxCount: 1 },
  { name: `certificate_18`, maxCount: 1 },
  { name: `certificate_19`, maxCount: 1 },
  { name: `certificate_20`, maxCount: 1 },

  { name: `document`, maxCount: 1 },
  { name: `document_0`, maxCount: 1 },
  { name: `document_1`, maxCount: 1 },
  { name: `document_2`, maxCount: 1 },
  { name: `document_3`, maxCount: 1 },
  { name: `document_4`, maxCount: 1 },
  { name: `document_5`, maxCount: 1 },
  { name: `document_6`, maxCount: 1 },
  { name: `document_7`, maxCount: 1 },
  { name: `document_8`, maxCount: 1 },
  { name: `document_9`, maxCount: 1 },
  { name: `document_10`, maxCount: 1 },

  { name: "panCard", maxCount: 1 },
  { name: "10th", maxCount: 1 },
  { name: "12th", maxCount: 1 },
  { name: "Diploma", maxCount: 1 },
  { name: "Graduation", maxCount: 1 },
  { name: "Post Graduation", maxCount: 1 },
]);

const uploadProjectDocuments = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).array("projectDocuments", 20);

const uploadTaskDocuments = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).array("taskDocuments", 20);

const uploadTaskDetailDocuments = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).array("taskDetailDocuments", 20);

const uploadJobApplicationDocument = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "document", maxCount: 1 }]);

const uploadAwardIcon = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "icon", maxCount: 1 }]);

const uploadGroupIcon = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "icon", maxCount: 1 }]);

const uploadMenuIcon = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "icon", maxCount: 1 }]);

const uploadCompanyLogo = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([
  { name: "logoImage", maxCount: 1 },
  { name: "logoImage2", maxCount: 1 },
]);

const uploadMultipleFiles = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "multipleFiles" }]);

const uploadScManual = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "pdfManual" }]);

const uploadCurrencySymbol = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "currencySymbol", maxCount: 1 }]);

const uploadPolicyDocument = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "document", maxCount: 1 }]);

const uploadDocument = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "documentFile", maxCount: 1 }]);

const uploadSignedPolicyDocument = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "signedDocument", maxCount: 1 }]);

const uploadExpenseFile = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "expenseFile", maxCount: 1 }]);

const uploadInvoiceFile = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "invoiceFile", maxCount: 1 }]);

const uploadLeaveAttachment = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "leaveAttachment", maxCount: 1 }]);

const uploadScreenCaptureExe = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([{ name: "scFile", maxCount: 1 }]);

const uploadAdditionAllowance = multer({
  storage: storageEngine,
  fileFilter: fileFilter,
}).fields([
  { name: `additionalDocument`, maxCount: 1 },
  { name: `additionalDocument_0`, maxCount: 1 },
  { name: `additionalDocument_1`, maxCount: 1 },
  { name: `additionalDocument_2`, maxCount: 1 },
  { name: `additionalDocument_3`, maxCount: 1 },
  { name: `additionalDocument_4`, maxCount: 1 },
  { name: `additionalDocument_5`, maxCount: 1 },
  { name: `additionalDocument_6`, maxCount: 1 },
  { name: `additionalDocument_7`, maxCount: 1 },
  { name: `additionalDocument_8`, maxCount: 1 },
  { name: `additionalDocument_9`, maxCount: 1 },
  { name: `additionalDocument_10`, maxCount: 1 },
]);

module.exports = {
  employeeProfile,
  uploadProjectDocuments,
  uploadTaskDocuments,
  uploadTaskDetailDocuments,
  uploadJobApplicationDocument,
  uploadAwardIcon,
  uploadMenuIcon,
  uploadCompanyLogo,
  uploadCurrencySymbol,
  uploadPolicyDocument,
  uploadSignedPolicyDocument,
  uploadDocument,
  uploadExpenseFile,
  uploadInvoiceFile,
  uploadMultipleFiles,
  uploadGroupIcon,
  uploadLeaveAttachment,
  uploadScreenCaptureExe,
  uploadScManual,
  uploadAdditionAllowance,
};
