module.exports.checkFileType = (extension) => {
  if (["png", "jpeg", "jpg", "svg "].includes(extension)) {
    return "image";
  } else if (["mp4", "mkv", "mov", "wmv"].includes(extension)) {
    return "video";
  } else if (["mp3", "ogg", "wav"].includes(extension)) {
    return "audio";
  } else if (["pdf"].includes(extension)) {
    return "pdf";
  } else if (["docx", "doc"].includes(extension)) {
    return "document";
  } else {
    return "";
  }
};

module.exports.validMimeTypes = [
  "image/jpeg",
  "image/jpg",
  "image/svg",
  "image/png",
  "image/gif",
  "application/pdf",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "video/mp4",
  "video/x-matroska",
  "video/quicktime",
  "video/x-ms-wmv",
  "audio/mp4",
  "audio/ogg",
  "audio/wave",
  "audio/wav",
  "audio/mpeg",
  "audio/webm",
  "video/webm",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip", // Added for ZIP files
  "application/x-rar-compressed", // Added for RAR files
  "application/java-archive", // Added for JAR files
  "application/octet-stream",
  "",
  "image/webp", // Added support for WebP
];
