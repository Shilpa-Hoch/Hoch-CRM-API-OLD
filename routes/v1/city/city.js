const express = require("express");
const cityRouter = express.Router({ mergeParams: true });
const cityController = require("../../../controllers/city/cityController");
const verifyToken = require("../../../middlewares/authentication");

cityRouter.get("/cities/all", verifyToken, cityController.getAllCities);
cityRouter.get("/states/cities", verifyToken, cityController.getCities);
cityRouter.get(
  "/states/:stateId/cities/all",
  // verifyToken,
  cityController.getAllCitiesFromState
);
cityRouter.post("/states/cities", verifyToken, cityController.createCity);

module.exports = cityRouter;
