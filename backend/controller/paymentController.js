
const Razorpay = require("razorpay");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../model/Order");
const Product = require("../model/Product");

const RESERVATION_MINUTES = 15;

const getRazorpay = () => {
  if (
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET
  ) {
    throw new Error("Razorpay keys are not configured.");
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

const isValidHex = (value, length = 64) => {
  return (
    typeof value === "string" &&
    value.length === length &&
    /^[a-fA-F0-9]+$/.test(value)
  );
};


// Atomically mark a captured payment as paid.
const markOrderPaid = async ({
  razorpayOrderId,
  paymentId,
  amount,
  currency,
}) => {
  const session = await mongoose.startSession();

  let result;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({
        razorpayOrderId,
      }).session(session);

      if (!order) {
        throw new Error("Matching Shoppy order not found.");
      }

      // Validate payment amount and currency.
      if (
        amount !== Math.round(order.totalAmount * 100) ||
        currency !== "INR"
      ) {
        throw new Error("Payment amount or currency does not match.");
      }

      // Prevent duplicate payment processing.
      if (order.paymentStatus === "Paid") {
        if (order.paymentId === paymentId) {
          result = {
            alreadyPaid: true,
            inventoryIssue: order.inventoryIssue,
          };
          return;
        }

        throw new Error(
          "Order has already been paid with another payment."
        );
      }

      // Reservation was already released.
      // Do not deduct stock again.
      if (!order.stockReserved) {
        order.paymentStatus = "Paid";
        order.paymentId = paymentId;
        order.paidAt = new Date();
        order.inventoryIssue = true;

        await order.save({ session });

        result = {
          alreadyPaid: false,
          inventoryIssue: true,
        };

        return;
      }

      // Stock was reserved when the order was created.
      // Mark payment successful without deducting stock again.
      order.paymentStatus = "Paid";
      order.paymentId = paymentId;
      order.paidAt = new Date();
      order.inventoryIssue = false;

      await order.save({ session });

      result = {
        alreadyPaid: false,
        inventoryIssue: false,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// CREATE RAZORPAY ORDER AND RESERVE STOCK
const createOrder = async (req, res) => {
  try {
    const { items, address } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Cart is empty.",
      });
    }

    if (
      !address?.fullName?.trim() ||
      !address?.street?.trim() ||
      !address?.city?.trim() ||
      !address?.postalCode?.trim() ||
      !address?.country?.trim()
    ) {
      return res.status(400).json({
        message: "Complete delivery address is required.",
      });
    }

    // Validate and combine duplicate product IDs.
    const quantities = new Map();

    for (const item of items) {
      const productId = String(item.productId || "");
      const quantity = Number(item.quantity);

      if (
        !mongoose.Types.ObjectId.isValid(productId) ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          message: "Invalid product ID or quantity.",
        });
      }

      quantities.set(
        productId,
        (quantities.get(productId) || 0) + quantity
      );
    }

    const productIds = [...quantities.keys()];

    const products = await Product.find({
      _id: { $in: productIds },
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        message: "One or more products were not found.",
      });
    }

    const productMap = new Map(
      products.map((product) => [
        product._id.toString(),
        product,
      ])
    );

    const normalizedItems = [];

    for (const [productId, quantity] of quantities.entries()) {
      const product = productMap.get(productId);

      if (
        !Number.isFinite(product.price) ||
        product.price < 0
      ) {
        return res.status(400).json({
          message: `Invalid price for ${product.name}.`,
        });
      }

      if (product.stock < quantity) {
        return res.status(409).json({
          message: `Insufficient stock for ${product.name}.`,
        });
      }

      normalizedItems.push({
        productId: product._id,
        quantity,
        price: product.price,
      });
    }

    const totalPaise = normalizedItems.reduce(
      (sum, item) =>
        sum + Math.round(item.price * 100) * item.quantity,
      0
    );

    if (
      !Number.isSafeInteger(totalPaise) ||
      totalPaise <= 0
    ) {
      return res.status(400).json({
        message: "Invalid order amount.",
      });
    }

    const totalAmount = totalPaise / 100;
    const razorpay = getRazorpay();

    // Create Razorpay order before reserving database stock.
    const razorpayOrder = await razorpay.orders.create({
      amount: totalPaise,
      currency: "INR",
      receipt: `shoppy_${Date.now()}`,
    });

    const reservationExpiresAt = new Date(
      Date.now() + RESERVATION_MINUTES * 60 * 1000
    );

    const session = await mongoose.startSession();

    let savedOrder;

    try {
      await session.withTransaction(async () => {
        // Conditional stock updates prevent overselling.
        for (const item of normalizedItems) {
          const update = await Product.updateOne(
            {
              _id: item.productId,
              stock: { $gte: item.quantity },
            },
            {
              $inc: { stock: -item.quantity },
            },
            { session }
          );

          if (update.modifiedCount !== 1) {
            throw new Error(
              "STOCK_UNAVAILABLE: Product stock changed. Please refresh your cart."
            );
          }
        }

        const createdOrders = await Order.create(
          [
            {
              user: req.user._id,
              items: normalizedItems,
              totalAmount,
              address: {
                fullName: address.fullName.trim(),
                street: address.street.trim(),
                city: address.city.trim(),
                postalCode: address.postalCode.trim(),
                country: address.country.trim(),
              },
              razorpayOrderId: razorpayOrder.id,
              paymentStatus: "Pending",
              status: "Pending",
              stockReserved: true,
              inventoryIssue: false,
              reservationExpiresAt,
            },
          ],
          { session }
        );

        savedOrder = createdOrders[0];
      });
    } finally {
      await session.endSession();
    }

    return res.status(201).json({
      message: "Payment order created successfully.",
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
      },
      databaseOrderId: savedOrder._id,
      keyId: process.env.RAZORPAY_KEY_ID,
      reservationExpiresAt,
    });
  } catch (error) {
    console.error("Create payment order error:", error);

    if (error.message?.startsWith("STOCK_UNAVAILABLE:")) {
      return res.status(409).json({
        message: error.message.replace("STOCK_UNAVAILABLE: ", ""),
      });
    }

    return res.status(500).json({
      message: "Unable to create payment order.",
    });
  }
};

// VERIFY PAYMENT FROM FRONTEND
const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !isValidHex(razorpay_signature)
    ) {
      return res.status(400).json({
        message: "Invalid payment verification details.",
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      return res.status(500).json({
        message: "Payment verification is not configured.",
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expected = Buffer.from(generatedSignature, "hex");
    const received = Buffer.from(razorpay_signature, "hex");

    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.status(400).json({
        message: "Invalid payment signature.",
      });
    }

    const order = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        message: "Matching Shoppy order not found.",
      });
    }

    const razorpay = getRazorpay();

    const [payment, razorpayOrder] = await Promise.all([
      razorpay.payments.fetch(razorpay_payment_id),
      razorpay.orders.fetch(razorpay_order_id),
    ]);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.status !== "captured" ||
      razorpayOrder.status !== "paid" ||
      payment.amount !== Math.round(order.totalAmount * 100) ||
      payment.currency !== "INR"
    ) {
      return res.status(400).json({
        message: "Payment has not been captured for this order.",
        paymentStatus: payment.status,
      });
    }

    const result = await markOrderPaid({
      razorpayOrderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      amount: payment.amount,
      currency: payment.currency,
    });

    return res.status(200).json({
      message: result.inventoryIssue
        ? "Payment captured, but inventory needs manual attention."
        : "Payment verified successfully.",
      verified: true,
      inventoryIssue: result.inventoryIssue,
    });
  } catch (error) {
    console.error("Payment verification error:", error);

    return res.status(500).json({
      message: "Payment verification failed.",
    });
  }
};

// RAZORPAY WEBHOOK
const razorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-razorpay-signature"];

    if (!webhookSecret) {
      console.error("Razorpay webhook secret is missing.");
      return res.sendStatus(500);
    }

    if (!Buffer.isBuffer(req.body) || !isValidHex(signature)) {
      return res.sendStatus(400);
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(req.body)
      .digest("hex");

    const expected = Buffer.from(expectedSignature, "hex");
    const received = Buffer.from(signature, "hex");

    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.sendStatus(400);
    }

    const event = JSON.parse(req.body.toString("utf8"));

    // Only captured payments complete an order.
    if (event.event === "payment.captured") {
      const payment = event.payload?.payment?.entity;

      if (!payment?.order_id || !payment?.id) {
        return res.sendStatus(400);
      }

      if (
        payment.status !== "captured" ||
        payment.currency !== "INR"
      ) {
        return res.sendStatus(200);
      }

      const result = await markOrderPaid({
        razorpayOrderId: payment.order_id,
        paymentId: payment.id,
        amount: payment.amount,
        currency: payment.currency,
      });

      if (result.inventoryIssue) {
        console.error(
          "MANUAL REFUND/INVENTORY REVIEW REQUIRED:",
          payment.order_id
        );
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return res.sendStatus(500);
  }
};

// EXPIRE ABANDONED RESERVATIONS
const expirePendingReservations = async () => {
  try {
    const expiredOrders = await Order.find({
      paymentStatus: "Pending",
      stockReserved: true,
      reservationExpiresAt: { $lte: new Date() },
    }).limit(50);

    const razorpay = getRazorpay();

    for (const order of expiredOrders) {
      try {
        const razorpayOrder = await razorpay.orders.fetch(
          order.razorpayOrderId
        );

        let finalPaymentStatus = "Expired";

        if (
          razorpayOrder.status === "paid" ||
          razorpayOrder.status === "attempted"
        ) {
          const paymentResult =
            await razorpay.orders.fetchPayments(
              order.razorpayOrderId
            );

          const payments = paymentResult.items || [];

          const capturedPayment = payments.find(
            (payment) => payment.status === "captured"
          );

          if (capturedPayment) {
            await markOrderPaid({
              razorpayOrderId: order.razorpayOrderId,
              paymentId: capturedPayment.id,
              amount: capturedPayment.amount,
              currency: capturedPayment.currency,
            });

            continue;
          }

          const allPaymentsFailed =
            payments.length > 0 &&
            payments.every(
              (payment) => payment.status === "failed"
            );

          if (
            razorpayOrder.status === "attempted" &&
            allPaymentsFailed
          ) {
            finalPaymentStatus = "Failed";
          } else {
            // An attempt may still be processing or retryable.
            continue;
          }
        } else if (razorpayOrder.status !== "created") {
          continue;
        }

        const session = await mongoose.startSession();

        try {
          await session.withTransaction(async () => {
            const currentOrder = await Order.findOne({
              _id: order._id,
              paymentStatus: "Pending",
              stockReserved: true,
              reservationExpiresAt: { $lte: new Date() },
            }).session(session);

            if (!currentOrder) {
              return;
            }

            for (const item of currentOrder.items) {
              await Product.updateOne(
                { _id: item.productId },
                { $inc: { stock: item.quantity } },
                { session }
              );
            }

            currentOrder.paymentStatus = finalPaymentStatus;
            currentOrder.stockReserved = false;

            await currentOrder.save({ session });
          });
        } finally {
          await session.endSession();
        }
      } catch (error) {
        console.error(
          `Reservation expiry failed for ${order._id}:`,
          error.message
        );
      }
    }
  } catch (error) {
    console.error("Reservation expiry worker error:", error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  razorpayWebhook,
  expirePendingReservations,
};
