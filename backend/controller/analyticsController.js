
const Order = require("../model/Order");
const User = require("../model/User");
const Product = require("../model/Product");

const getAdminStats = async (req, res) => {
  try {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      paidOrders,
      pendingOrders,
      failedOrders,
      revenueResult,
    ] = await Promise.all([
      Product.countDocuments({}),
      User.countDocuments({ role: "user" }),
      Order.countDocuments({}),
      Order.countDocuments({ paymentStatus: "Paid" }),
      Order.countDocuments({ paymentStatus: "Pending" }),
      Order.countDocuments({ paymentStatus: "Failed" }),
      Order.aggregate([
        { $match: { paymentStatus: "Paid" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
          },
        },
      ]),
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    return res.status(200).json({
      totalProducts,
      totalUsers,
      totalOrders,
      paidOrders,
      pendingOrders,
      failedOrders,
      totalRevenue,
    });
  } catch (error) {
    console.error("Analytics error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch store analytics.",
    });
  }
};

module.exports = { getAdminStats };
