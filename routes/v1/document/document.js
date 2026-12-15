const express = require("express");
const documentRouter = express.Router();
const documentController = require("../../../controllers/document/documentController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

documentRouter.get("/", verifyToken, documentController.getDocuments);
documentRouter.get("/:id/comments", verifyToken, documentController.getDocumentWithComments);

documentRouter.get("/:id/comments/:documentCommentId", verifyToken, documentController.getReplyComments);

documentRouter.post("/save/create", verifyToken, upload.uploadDocument, documentController.saveCreateDocument);

documentRouter.put("/save/create/:id", verifyToken, upload.uploadDocument, documentController.updateCreateDocument);

documentRouter.put("/:id/comments/:documentCommentId", verifyToken, documentController.getReplyComments);

documentRouter.post("/upload", verifyToken, upload.uploadDocument, documentController.createDocument);

documentRouter.post("/comments", verifyToken, documentController.addComment);
documentRouter.put("/comments/:documentCommentId", verifyToken, documentController.updateDocumentComments);

module.exports = documentRouter;
