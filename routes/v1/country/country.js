const express = require("express");
const countryRouter = express.Router();
const countryController = require("../../../controllers/country/countryController");
const verifyToken = require("../../../middlewares/authentication");
const upload = require("../../../middlewares/s3UploadMiddleware");

countryRouter.get("/", verifyToken, countryController.getCountries);
countryRouter.get("/all", countryController.getAllCountries);
countryRouter.post("/", upload.uploadCurrencySymbol, verifyToken, countryController.createCountry);
countryRouter.get("/:countryId/timezone/all", countryController.getTimezoneFromCountry);

module.exports = countryRouter;
