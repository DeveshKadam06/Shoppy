
import React, { useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api";
import { AuthContext } from "../context/AuthContext";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const initialForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  stock: "",
};

export default function AdminDashboard() {
  const { user, loading: authLoading } = useContext(AuthContext);

  const [section, setSection] = useState("overview");
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [image, setImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");


  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const [analyticsData, productData, orderData, customerData] =
        await Promise.all([
          api("/analytics"),
          api("/products"),
          api("/orders"),
          api("/auth/users"),
        ]);

      setStats(analyticsData.stats || analyticsData);
      setProducts(Array.isArray(productData) ? productData : []);
      setOrders(Array.isArray(orderData) ? orderData : []);
      setCustomers(Array.isArray(customerData) ? customerData : []);
    } catch (err) {
      setError(
        err.message ||
          "Unable to load admin information. Check your login and backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadDashboard();
    }
  }, [user]);

  if (authLoading) {
    return <div className="admin-loading">Checking admin access...</div>;
  }

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;

  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setImage(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const openEditForm = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      category: product.category || "",
      stock: product.stock ?? 0,
    });
    setImage(null);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!editingId && !image) {
      setError("Please select an image for the new product.");
      return;
    }

    if (Number(form.price) < 0 || Number(form.stock) < 0) {
      setError("Price and stock cannot be negative.");
      return;
    }

    if (!Number.isInteger(Number(form.stock))) {
      setError("Stock must be a whole number.");
      return;
    }

    setSaving(true);

    try {
      const data = new FormData();

      data.append("name", form.name.trim());
      data.append("description", form.description.trim());
      data.append("price", form.price);
      data.append("category", form.category.trim());
      data.append("stock", form.stock);

      if (image) data.append("image", image);

      await api(
        editingId ? `/products/${editingId}` : "/products",
        {
          method: editingId ? "PUT" : "POST",
          body: data,
        }
      );

      setNotice(
        editingId
          ? "Product updated successfully."
          : "Product added successfully."
      );

      setShowForm(false);
      setForm(initialForm);
      setImage(null);
      setEditingId(null);

      const updatedProducts = await api("/products");
      setProducts(updatedProducts);
    } catch (err) {
      setError(err.message || "Unable to save product.");
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Delete "${product.name}" permanently?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await api(`/products/${product._id}`, {
        method: "DELETE",
      });

      setProducts((current) =>
        current.filter((item) => item._id !== product._id)
      );

      setNotice("Product deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete product.");
    }
  };

const changeOrderStatus = async (orderId, status) => {
  setError("");
  setNotice("");
  setUpdatingOrderId(orderId);

  try {
    const data = await api(`/orders/${orderId}/status`, {
      method: "PUT",
      body: { status },
    });

    setOrders((current) =>
      current.map((order) =>
        order._id === orderId
          ? { ...order, ...data.order }
          : order
      )
    );

    setNotice(data.message);
  } catch (err) {
    setError(err.message || "Unable to update order status.");
    await loadDashboard();
  } finally {
    setUpdatingOrderId(null);
  }
};

  const cards = [
    {
      label: "Total Products",
      value: stats?.totalProducts ?? products.length,
      icon: "▦",
    },
    {
      label: "Total Customers",
      value: stats?.totalUsers ?? customers.length,
      icon: "♙",
    },
    {
      label: "Total Orders",
      value: stats?.totalOrders ?? orders.length,
      icon: "▤",
    },
    {
      label: "Paid Revenue",
      value: money(stats?.totalRevenue),
      icon: "₹",
    },
  ];

  const navigation = [
    ["overview", "Overview"],
    ["products", "Products"],
    ["orders", "Orders"],
    ["customers", "Customers"],
  ];

  return (
    <div className="admin-page">
      <div className="admin-heading">
        <div>
          <span className="admin-eyebrow">SHOPPY MANAGEMENT</span>
          <h1>Admin Dashboard</h1>
          <p>Welcome back, {user.name}. Manage your store here.</p>
        </div>

        <span className="admin-role">ADMINISTRATOR</span>
      </div>

      <div className="admin-navigation">
        {navigation.map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={section === value ? "active" : ""}
            onClick={() => {
              setSection(value);
              setError("");
              setNotice("");
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="admin-error">{error}</div>}
      {notice && <div className="admin-notice">{notice}</div>}

      {loading ? (
        <div className="admin-loading">Loading store information...</div>
      ) : (
        <>
          {section === "overview" && (
            <>
              <div className="admin-stats-grid">
                {cards.map((card) => (
                  <div className="admin-stat-card" key={card.label}>
                    <span className="admin-stat-icon">{card.icon}</span>
                    <p>{card.label}</p>
                    <h2>{card.value}</h2>
                  </div>
                ))}
              </div>

              <section className="admin-section">
                <h2>Payment overview</h2>

                <div className="admin-stats-grid admin-payment-grid">
                  <div className="admin-stat-card">
                    <p>Paid orders</p>
                    <h2>{stats?.paidOrders ?? 0}</h2>
                  </div>

                  <div className="admin-stat-card">
                    <p>Pending orders</p>
                    <h2>{stats?.pendingOrders ?? 0}</h2>
                  </div>

                  <div className="admin-stat-card">
                    <p>Failed orders</p>
                    <h2>{stats?.failedOrders ?? 0}</h2>
                  </div>
                </div>
              </section>

              <section className="admin-section">
                <h2>Quick management</h2>

                <div className="admin-actions-grid">
                  {navigation.slice(1).map(([value, label]) => (
                    <button
                      type="button"
                      className="admin-action-card"
                      key={value}
                      onClick={() => setSection(value)}
                    >
                      <h3>Manage {label}</h3>
                      <p>
                        {value === "products"
                          ? "Add, edit, update stock and delete products."
                          : value === "orders"
                          ? "Review purchases, payments and delivery status."
                          : "View your registered Shoppy customers."}
                      </p>
                      <span className="admin-action-link">
                        Open {label} →
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {section === "products" && (
            <section className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <span className="admin-eyebrow">INVENTORY</span>
                  <h2>Product management</h2>
                  <p>{products.length} products in your store</p>
                </div>

                <button
                  type="button"
                  className="admin-primary-button"
                  onClick={openAddForm}
                >
                  + Add product
                </button>
              </div>

              {showForm && (
                <form className="admin-product-form" onSubmit={saveProduct}>
                  <h3>{editingId ? "Edit product" : "Add new product"}</h3>

                  <label>
                    Product name
                    <input
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Description
                    <textarea
                      required
                      rows="4"
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                    />
                  </label>

                  <div className="admin-form-row">
                    <label>
                      Price (₹)
                      <input
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.price}
                        onChange={(e) =>
                          setForm({ ...form, price: e.target.value })
                        }
                      />
                    </label>

                    <label>
                      Stock quantity
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        value={form.stock}
                        onChange={(e) =>
                          setForm({ ...form, stock: e.target.value })
                        }
                      />
                    </label>
                  </div>

                  <label>
                    Category
                    <input
                      required
                      placeholder="For example: Electronics"
                      value={form.category}
                      onChange={(e) =>
                        setForm({ ...form, category: e.target.value })
                      }
                    />
                  </label>

                  <label>
                    Product image {editingId ? "(optional)" : "(required)"}
                    <input
                      type="file"
                      accept="image/*"
                      required={!editingId}
                      onChange={(e) =>
                        setImage(e.target.files?.[0] || null)
                      }
                    />
                    <small>
                      Maximum image size: 5 MB. Images are uploaded by the
                      backend to Cloudinary.
                    </small>
                  </label>

                  {image && (
                    <p className="admin-file-name">
                      Selected: {image.name}
                    </p>
                  )}

                  <div className="admin-form-actions">
                    <button
                      type="submit"
                      className="admin-primary-button"
                      disabled={saving}
                    >
                      {saving
                        ? "Saving..."
                        : editingId
                        ? "Save changes"
                        : "Create product"}
                    </button>

                    <button
                      type="button"
                      className="admin-secondary-button"
                      onClick={() => {
                        setShowForm(false);
                        setEditingId(null);
                        setForm(initialForm);
                        setImage(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.map((product) => (
                      <tr key={product._id}>
                        <td>
                          <div className="admin-product-cell">
                            <img
                              src={
                                product.imageUrl ||
                                "https://placehold.co/80x80?text=Shoppy"
                              }
                              alt={product.name}
                            />
                            <strong>{product.name}</strong>
                          </div>
                        </td>
                        <td>{product.category}</td>
                        <td>{money(product.price)}</td>
                        <td>{product.stock}</td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              onClick={() => openEditForm(product)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="danger"
                              onClick={() => deleteProduct(product)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {!products.length && (
                      <tr>
                        <td colSpan="5">No products found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {section === "orders" && (
            <section className="admin-section">
              <span className="admin-eyebrow">SALES AND DELIVERY</span>
              <h2>Order management</h2>
              <p>Review orders and update delivery progress.</p>

              <div className="admin-orders-list">
                {orders.map((order) => (
                  <article className="admin-order-card" key={order._id}>
                    <div className="admin-order-heading">
                      <div>
                        <strong>
                          Order #{order._id.slice(-8).toUpperCase()}
                        </strong>
                        <small>
                          {new Date(order.createdAt).toLocaleString("en-IN")}
                        </small>
                      </div>

                      <strong>{money(order.totalAmount)}</strong>
                    </div>

                    <div className="admin-order-details">
                      <p>
                        <b>Customer:</b>{" "}
                        {order.user?.name || "Customer information unavailable"}
                      </p>
                      <p>
                        <b>Email:</b>{" "}
                        {order.user?.email || "Not available"}
                      </p>
                      <p>
                        <b>Payment:</b>{" "}
                        {order.paymentStatus || "Unknown"}
                      </p>
                      <p>
                        <b>Payment ID:</b>{" "}
                        {order.paymentId || "Not available"}
                      </p>
                      <p>
                        <b>Razorpay Order ID:</b>{" "}
                        {order.razorpayOrderId || "Not available"}
                      </p>
                    </div>

                    <div className="admin-order-items">
                      <b>Items</b>
                      {(order.items || []).map((item, index) => (
                        <p key={item._id || index}>
                          {item.productId?.name || "Product"} ×{" "}
                          {item.quantity} — {money(item.price * item.quantity)}
                        </p>
                      ))}
                    </div>

                    <div className="admin-order-footer">
  <label>
    Delivery status
<select
  value={order.status}
  disabled={
    order.paymentStatus !== "Paid" ||
    updatingOrderId === order._id ||
    ["Delivered", "Cancelled"].includes(order.status)
  }
  onChange={(e) =>
    changeOrderStatus(order._id, e.target.value)
  }
>
  {(() => {
    const nextStatuses = {
      Pending: ["Processing"],
      Processing: ["Shipped"],
      Shipped: ["Delivered"],
      Delivered: [],
      Cancelled: [],
    };

    return [order.status, ...(nextStatuses[order.status] || [])].map(
      (status) => (
        <option key={status} value={status}>
          {status}
        </option>
      )
    );
  })()}
</select>

{updatingOrderId === order._id && (
  <span>Updating...</span>
)}

    {updatingOrderId === order._id && (
      <small>Updating order...</small>
    )}
  </label>
</div>
                  </article>
                ))}

                {!orders.length && <p>No orders found.</p>}
              </div>
            </section>
          )}

          {section === "customers" && (
            <section className="admin-section">
              <span className="admin-eyebrow">CUSTOMER DIRECTORY</span>
              <h2>Registered customers</h2>
              <p>{customers.length} registered accounts</p>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Email verified</th>
                      <th>Joined</th>
                    </tr>
                  </thead>

                  <tbody>
                    {customers.map((customer) => (
                      <tr key={customer._id}>
                        <td><strong>{customer.name}</strong></td>
                        <td>{customer.email}</td>
                        <td>{customer.role}</td>
                        <td>{customer.emailVerified ? "Yes" : "No"}</td>
                        <td>
                          {customer.createdAt
                            ? new Date(customer.createdAt).toLocaleDateString(
                                "en-IN"
                              )
                            : "Not available"}
                        </td>
                      </tr>
                    ))}

                    {!customers.length && (
                      <tr>
                        <td colSpan="5">No customers found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
