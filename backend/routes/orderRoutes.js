
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const {
  myOrders,
  getOrders,
  updateOrderStatus,
} = require("../controller/orderController");

// Customer: view only their own paid orders
router.get("/myorders", protect, myOrders);

// Admin: view all orders
router.get("/", protect, admin, getOrders);

// Admin: update delivery status
router.put("/:id/status", protect, admin, updateOrderStatus);

module.exports = router;
