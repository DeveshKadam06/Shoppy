const express = require("express");
const router = express.Router();

const { getAdminStats } = require("../controller/analyticsController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

router.get("/", protect, admin, getAdminStats);

module.exports = router;