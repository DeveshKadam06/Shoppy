
const express = require("express");
const router = express.Router();

const {
  registerUser,
  verifyEmail,
  resendOTP,
  loginUser,
  getUsers,
  forgotPassword,
  resetPassword,
} = require("../controller/authController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

router.post("/register", registerUser);
router.post("/verify-email", verifyEmail);
router.post("/resend-otp", resendOTP);
router.post("/login", loginUser);

// Password recovery
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

router.get("/users", protect, admin, getUsers);

module.exports = router;
