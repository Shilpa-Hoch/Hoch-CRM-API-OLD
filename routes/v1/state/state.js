const express = require("express");
const stateRouter = express.Router({ mergeParams: true });
const stateController = require("../../../controllers/state/stateController");
const verifyToken = require("../../../middlewares/authentication");

stateRouter.get("/states/all", verifyToken, stateController.getAllStates);
stateRouter.get("/countries/states", verifyToken, stateController.getStates);
stateRouter.get(
  "/countries/:countryId/states/all",
  // verifyToken,
  stateController.getStatesFromCountry
);
stateRouter.post("/countries/states", verifyToken, stateController.createState);

module.exports = stateRouter;
