
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user",
    },
    emailVerified: {
        type: Boolean,
        default: false,
    },
    emailOtpHash: {
        type: String,
        default: null,
    },
    emailOtpExpires: {
        type: Date,
        default: null,
    },
    emailOtpAttempts: {
        type: Number,
        default: 0,
    },

passwordResetToken: {
  type: String,
  default: null,
},
passwordResetExpires: {
  type: Date,
  default: null,
},

    createdAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model("User", userSchema);
