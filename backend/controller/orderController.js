const mongoose = require("mongoose");
const Order = require("../model/Order");
const { sendEmail } = require("../utils/sendEmail");

// CUSTOMER: GET OWN PAID ORDERS
const myOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
      paymentStatus: "Paid",
    })
      .populate("items.productId", "name imageUrl price")
      .sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Customer orders error:", error);
    return res.status(500).json({
      message: "Unable to fetch your orders.",
    });
  }
};

// ADMIN: GET ALL ORDERS
const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("user", "name email")
      .populate("items.productId", "name imageUrl price")
      .sort({ createdAt: -1 });

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Admin orders error:", error);
    return res.status(500).json({
      message: "Unable to fetch orders.",
    });
  }
};

// ADMIN: UPDATE DELIVERY STATUS AND EMAIL CUSTOMER
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid order ID.",
      });
    }

    const allowedTransitions = {
      Pending: ["Processing"],
      Processing: ["Shipped"],
      Shipped: ["Delivered"],
      Delivered: [],
      Cancelled: [],
    };

    if (!Object.prototype.hasOwnProperty.call(allowedTransitions, status)) {
      return res.status(400).json({
        message: "Invalid delivery status.",
      });
    }

    const existingOrder = await Order.findById(id).populate(
      "user",
      "name email"
    );

    if (!existingOrder) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    if (existingOrder.paymentStatus !== "Paid") {
      return res.status(400).json({
        message: "You can only update the delivery status of a paid order.",
      });
    }

    const currentStatus = existingOrder.status;
    const nextStatuses = allowedTransitions[currentStatus] || [];

    if (!nextStatuses.includes(status)) {
      return res.status(400).json({
        message: `Invalid status change: ${currentStatus} to ${status}.`,
        allowedNextStatuses: nextStatuses,
      });
    }

    // Atomic update prevents two admin requests from overwriting each other.
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: id,
        status: currentStatus,
        paymentStatus: "Paid",
      },
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("user", "name email")
      .populate("items.productId", "name imageUrl price");

    if (!updatedOrder) {
      return res.status(409).json({
        message: "This order was updated by another request. Refresh and try again.",
      });
    }

    const customerName = updatedOrder.user?.name || "Customer";
    const customerEmail = updatedOrder.user?.email;
    const orderId = updatedOrder._id.toString();

    const emailMessages = {
      Processing: {
        subject: "Your Shoppy order is being processed",
        body: `Hello ${customerName},

Good news! Your Shoppy order has been confirmed and is now being processed.

Order ID: ${orderId}
Current status: Processing
Order amount: ₹${updatedOrder.totalAmount}

We are preparing your items for shipment.

Thank you for shopping with Shoppy!`,
      },

      Shipped: {
        subject: "Your Shoppy order has been shipped",
        body: `Hello ${customerName},

Your Shoppy order is on its way!

Order ID: ${orderId}
Current status: Shipped
Order amount: ₹${updatedOrder.totalAmount}

Your package has been handed over for delivery.

Thank you for shopping with Shoppy!`,
      },

      Delivered: {
        subject: "Your Shoppy order has been delivered",
        body: `Hello ${customerName},

Your Shoppy order has been marked as delivered.

Order ID: ${orderId}
Current status: Delivered
Order amount: ₹${updatedOrder.totalAmount}

We hope you enjoy your purchase. Thank you for shopping with Shoppy!`,
      },
    };

    let emailSent = false;

    if (customerEmail && emailMessages[status]) {
      try {
        await sendEmail(
          customerEmail,
          emailMessages[status].subject,
          emailMessages[status].body
        );

        emailSent = true;
      } catch (emailError) {
        // Do not undo the order update if the email service fails.
        console.error("Order status email failed:", emailError.message);
      }
    }

    return res.status(200).json({
      message: emailSent
        ? `Order updated to ${status}. Customer email sent.`
        : `Order updated to ${status}, but the customer email could not be sent.`,
      emailSent,
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Order status update error:", error);

    return res.status(500).json({
      message: "Unable to update order status.",
    });
  }
};

module.exports = {
  myOrders,
  getOrders,
  updateOrderStatus,
};