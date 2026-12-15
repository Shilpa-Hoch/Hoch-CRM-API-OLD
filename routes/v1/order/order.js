const express = require("express");
const orderRouter = express.Router();
const orderController = require("../../../controllers/order/orderController");
const verifyToken = require("../../../middlewares/authentication");

orderRouter.get("/", verifyToken, orderController.getOrders);
// orderRouter.get("/:id", verifyToken, orderController.getOrder);
orderRouter.post("/check/status", orderController.checkOrderStatus);
orderRouter.post("/pay", verifyToken, orderController.createOrder);

module.exports = orderRouter;
