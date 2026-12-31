
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Check SMTP configuration without sending an email
const verifyEmailConnection = async () => {
    try {
        await transporter.verify();
        console.log("Email service is ready.");
    } catch (error) {
        console.error("Email connection failed:", error.message);
    }
};

const sendEmail = async (to, subject, text) => {
    if (!to || typeof to !== "string" || !to.includes("@")) {
        throw new Error("A valid recipient email address is required.");
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        throw new Error("Email credentials are missing.");
    }

    try {
        const info = await transporter.sendMail({
            from: `"Shoppy Store" <${process.env.EMAIL_USER}>`,
            to: to.trim(),
            subject,
            text,
        });

        console.log("Email sent:", {
            recipient: to,
            messageId: info.messageId,
            accepted: info.accepted,
            rejected: info.rejected,
        });

        return info;
    } catch (error) {
        console.error("Email sending failed:", {
            message: error.message,
            code: error.code,
            response: error.response,
        });

        throw error;
    }
};

module.exports = {
    sendEmail,
    verifyEmailConnection,
};
