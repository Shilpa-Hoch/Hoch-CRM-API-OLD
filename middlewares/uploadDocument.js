const multer = require("multer");
const fs = require("fs");

// Setting storage engine

const storageEngine = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "profileImage") {
      const uploadPath = "./uploads/profiles/";
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    } else if (file.fieldname === "bankDocument") {
      const uploadPath = "./uploads/bankDocuments/";
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    } else if (file.fieldname === "10th" || file.fieldname === "12th" || file.fieldname === "Diploma" || file.fieldname === "Graduation" || file.fieldname === "Post Graduation") {
      const uploadPath = "./uploads/certificates/";
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    } else if (file.fieldname === "projectDocuments") {
      const uploadPath = "./uploads/projectDocuments/";
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    } else if (file.fieldname === "taskDocuments") {
      const uploadPath = "./uploads/taskDocuments/";
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    } else if (file.fieldname === "taskDetailDocuments") {
      const uploadPath = "./uploads/taskDetailDocuments/";
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }
      cb(null, uploadPath);
    } else {
      cb(new Error("Invalid fieldname"));
    }
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}--${file.originalname}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype == "image/jpeg" ||
    file.mimetype == "image/jpg" ||
    file.mimetype == "image/svg" ||
    file.mimetype == "image/png" ||
    file.mimetype == "application/pdf" ||
    file.mimetype == "application/msword" ||
    file.mimetype == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    file.mimetype == "video/mp4" ||
    file.mimetype == "video/x-matroska" ||
    file.mimetype == "video/quicktime" ||
    file.mimetype == "video/x-ms-wmv" ||
    file.mimetype == "audio/mp4" ||
    file.mimetype == "audio/ogg" ||
    file.mimetype == "audio/wave" ||
    file.mimetype == "audio/mpeg"
  ) {
    cb(null, true);
  } else {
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

module.exports = {
  employeeProfile,
  uploadProjectDocuments,
  uploadTaskDocuments,
  uploadTaskDetailDocuments,
};
