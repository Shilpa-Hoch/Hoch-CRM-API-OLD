const express = require("express");
const clientRouter = express.Router();
const clientController = require("../../../controllers/masters/clientController");
const verifyToken = require("../../../middlewares/authentication");

clientRouter.get("/", verifyToken, clientController.getClients);
clientRouter.get("/all", verifyToken, clientController.getAllClients);
clientRouter.get("/:id", verifyToken, clientController.getClient);
clientRouter.post("/", verifyToken, clientController.createClient);
clientRouter.put("/:id", verifyToken, clientController.updateClient);
clientRouter.put("/status/:isActive", verifyToken, clientController.updateClientStatus);

module.exports = clientRouter;
