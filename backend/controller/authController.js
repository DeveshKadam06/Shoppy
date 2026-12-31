
const User = require("../model/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendEmail } = require("../utils/sendEmail");

const OTP_VALIDITY_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });

const generateOTP = () =>
  crypto.randomInt(100000, 1000000).toString();

const hashOTP = (otp) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(otp)
    .digest("hex");

// Calculate when the current OTP was sent using its expiry time.
const getOTPSentAt = (user) => {
  if (!user.emailOtpExpires) return null;

  return new Date(
    new Date(user.emailOtpExpires).getTime() - OTP_VALIDITY_MS
  );
};

const hasActiveOTP = (user) =>
  Boolean(
    user.emailOtpHash &&
    user.emailOtpExpires &&
    new Date(user.emailOtpExpires) > new Date()
  );

const isWithinCooldown = (user) => {
  if (!hasActiveOTP(user)) return false;

  const sentAt = getOTPSentAt(user);

  return (
    sentAt &&
    Date.now() - sentAt.getTime() < OTP_COOLDOWN_MS
  );
};

// Generate and send a new OTP.
const sendVerificationOTP = async (user) => {
  const otp = generateOTP();

  user.emailOtpHash = hashOTP(otp);
  user.emailOtpExpires = new Date(Date.now() + OTP_VALIDITY_MS);
  user.emailOtpAttempts = 0;

  await user.save();

  const message = `
Hello ${user.name},

Welcome to Shoppy!

Your email verification OTP is: ${otp}

This OTP is valid for 5 minutes.

Do not share this OTP with anyone.

Thank you,
Team Shoppy
`;

  try {
    await sendEmail(
      user.email,
      "Shoppy - Email Verification OTP",
      message
    );
  } catch (error) {
    // Do not leave a valid OTP behind if email delivery fails.
    user.emailOtpHash = null;
    user.emailOtpExpires = null;
    user.emailOtpAttempts = 0;
    await user.save();

    throw error;
  }
};

// REGISTER USER
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "JWT_SECRET is not configured",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    let user = await User.findOne({ email: normalizedEmail });

    if (user && user.emailVerified) {
      return res.status(400).json({
        message: "User already exists. Please login.",
      });
    }

    // If an OTP is already active, do not generate another one.
    if (user && hasActiveOTP(user)) {
      return res.status(200).json({
        message: isWithinCooldown(user)
          ? "An OTP has already been sent. Please check your email."
          : "Your previous OTP is still valid. Please use that OTP.",
        email: user.email,
        otpAlreadySent: true,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (user) {
      user.name = name.trim();
      user.password = hashedPassword;
    } else {
      user = new User({
  name: name.trim(),
  email: normalizedEmail,
  password: hashedPassword,
  role: "user",
});
    }

    await user.save();

    await sendVerificationOTP(user);

    return res.status(200).json({
      message: "Registration successful. One verification OTP has been sent.",
      email: user.email,
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      message: "Registration failed. Please try again.",
    });
  }
};

// VERIFY EMAIL
const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        message: "Email is already verified",
      });
    }

    if (!user.emailOtpHash || !user.emailOtpExpires) {
      return res.status(400).json({
        message: "No active OTP found. Please request a new OTP.",
      });
    }

    if (new Date(user.emailOtpExpires) < new Date()) {
      return res.status(400).json({
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    if (user.emailOtpAttempts >= 5) {
      return res.status(429).json({
        message: "Too many incorrect attempts. Please request a new OTP.",
      });
    }

    const submittedHash = hashOTP(String(otp).trim());

    const isValid = crypto.timingSafeEqual(
      Buffer.from(user.emailOtpHash, "hex"),
      Buffer.from(submittedHash, "hex")
    );

    if (!isValid) {
      user.emailOtpAttempts += 1;
      await user.save();

      return res.status(400).json({
        message: "Invalid OTP",
        attemptsRemaining: 5 - user.emailOtpAttempts,
      });
    }

    user.emailVerified = true;
    user.emailOtpHash = null;
    user.emailOtpExpires = null;
    user.emailOtpAttempts = 0;

    await user.save();

    return res.status(200).json({
      message: "Email verified successfully. You can now login.",
    });
  } catch (error) {
    console.error("OTP verification error:", error.message);

    return res.status(500).json({
      message: "Email verification failed.",
    });
  }
};

// RESEND OTP
const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found. Please register first.",
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        message: "Email is already verified",
      });
    }

    if (isWithinCooldown(user)) {
      return res.status(429).json({
        message: "Please wait 60 seconds before requesting another OTP.",
      });
    }

    await sendVerificationOTP(user);

    return res.status(200).json({
      message: "A new OTP has been sent to your email.",
    });
  } catch (error) {
    console.error("Resend OTP error:", error.message);

    return res.status(500).json({
      message: "Unable to resend OTP. Please try again.",
    });
  }
};

// LOGIN
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
      });
    }

    return res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
};

// ADMIN: GET ALL USERS
const getUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select("-password -emailOtpHash -emailOtpExpires -emailOtpAttempts");

    return res.status(200).json(users);
  } catch (error) {
    console.error("Get users error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch customers.",
    });
  }
};


// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await User.findOne({ email });

    // Same response whether the account exists or not.
    const safeMessage =
      "If an account exists with that email, a password reset link has been sent.";

    if (!user) {
      return res.status(200).json({ message: safeMessage });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      user.passwordResetToken = null;
      user.passwordResetExpires = null;
      await user.save();
      throw new Error("FRONTEND_URL is not configured.");
    }

    const resetLink =
      `${frontendUrl.replace(/\/$/, "")}/reset-password/${rawToken}`;

    try {
      await sendEmail(
        user.email,
        "Shoppy - Password Reset",
        `Hello ${user.name},

We received a request to reset your Shoppy password.

Open this link to create a new password:
${resetLink}

This link expires in 15 minutes. If you did not request this, ignore this email.

Team Shoppy`
      );
    } catch (emailError) {
      user.passwordResetToken = null;
      user.passwordResetExpires = null;
      await user.save();
      throw emailError;
    }

    return res.status(200).json({ message: safeMessage });
  } catch (error) {
    console.error("Forgot password error:", error.message);
    return res.status(500).json({
      message: "Unable to send the password reset email. Please try again.",
    });
  }
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        message: "Reset token and new password are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters.",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "This reset link is invalid or has expired. Request a new one.",
      });
    }

    user.password = await bcrypt.hash(password, 10);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;

    await user.save();

    return res.status(200).json({
      message: "Password changed successfully. You can now sign in.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);
    return res.status(500).json({
      message: "Unable to reset your password. Please try again.",
    });
  }
};



module.exports = {
  registerUser,
  verifyEmail,
  resendOTP,
  loginUser,
  getUsers,
  forgotPassword,
  resetPassword,
};
