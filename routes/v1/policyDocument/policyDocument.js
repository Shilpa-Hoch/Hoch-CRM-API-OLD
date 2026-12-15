const express = require("express");
const policyDocumentRouter = express.Router();
const policyDocumentController = require("../../../controllers/policyDocument/policyDocumentController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

policyDocumentRouter.get("/", verifyToken, policyDocumentController.getPolicyDocuments);
policyDocumentRouter.post("/getPolicyDocumentFromUserId", verifyToken, policyDocumentController.getPolicyDocumentFromUserId);
policyDocumentRouter.post("/", verifyToken, upload.uploadPolicyDocument, policyDocumentController.createPolicyDocument);
policyDocumentRouter.post("/get", policyDocumentController.getPolicyDocumentFromToken);

policyDocumentRouter.put("/:id", verifyToken, policyDocumentController.updateAndSendPolicyDocument);

policyDocumentRouter.put("/upload/signed/document", upload.uploadSignedPolicyDocument, policyDocumentController.uploadSignedPolicyDocument);

module.exports = policyDocumentRouter;
