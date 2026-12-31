
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const userRoutes = require("./routes/authRoutes");

const {
  razorpayWebhook,
  expirePendingReservations,
} = require("./controller/paymentController");

const app = express();

connectDB();

app.use(cors());

// IMPORTANT: Webhook must be registered BEFORE express.json().
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  razorpayWebhook
);

// Normal request body parsing.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send("Shoppy Backend is running");
});

app.use("/api/auth", userRoutes);
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payment", require("./routes/paymentRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Check for expired reservations once per minute.
setInterval(() => {
  expirePendingReservations();
}, 60 * 1000);

console.log("Shoppy reservation expiry worker started.");
