const express = require("express");
const eventsRouter = express.Router();
const eventsController = require("../../../controllers/event/eventsController");
const verifyToken = require("../../../middlewares/authentication");

eventsRouter.get("/", verifyToken, eventsController.getEvents);
eventsRouter.get("/:id", verifyToken, eventsController.getEvent);
eventsRouter.post("/", verifyToken, eventsController.createEvent);
eventsRouter.put("/:id", verifyToken, eventsController.updateEvent);
eventsRouter.put("/:id/status/:status", verifyToken, eventsController.updateEventStatus);
eventsRouter.delete("/:id", verifyToken, eventsController.deleteEvent);

module.exports = eventsRouter;
