import AdminDashboard from "./pages/AdminDashboard";
import ProductDetail from "./pages/ProductDetail";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProductCard from "./components/ProductCard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import About from "./pages/About";
import Profile from "./pages/Profile";
import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { api } from "./api";
import { AuthContext } from "./context/AuthContext";
import { CartContext } from "./context/CartContext";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(value);

const imageFor = (product) =>
  product.imageUrl || "https://placehold.co/600x600?text=Shoppy";
function Layout({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">{children}</main>
      <Footer />
    </div>
  );
}

function AdminRoute({ children }) {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <div className="admin-loading">Checking admin access...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
}function Home() {
  const [products, setProducts] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovering, setIsHovering] = useState(false);

  const heroSlides = [
    {
      image:
        "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=90",
      alt: "Premium fashion boutique interior",
      label: "FASHION",
    },
    {
      image:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1400&q=90",
      alt: "Premium red sneakers",
      label: "SNEAKERS",
    },
    {
      image:
        "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1400&q=90",
      alt: "Elegant leather handbag",
      label: "BAGS",
    },
    {
      image:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1400&q=90",
      alt: "Minimal wristwatch",
      label: "WATCHES",
    },
    {
      image:
        "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1400&q=90",
      alt: "Skincare and beauty products",
      label: "BEAUTY",
    },
    {
      image:
        "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1400&q=90",
      alt: "Contemporary home interior and decor",
      label: "HOME & LIVING",
    },
    {
      image:
        "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1400&q=90",
      alt: "Modern electronic devices",
      label: "TECHNOLOGY",
    },
  ];

  useEffect(() => {
    api("/products")
      .then((data) => {
        setProducts(Array.isArray(data) ? data : data.products || []);
      })
      .catch((err) => console.error("Home products error:", err));
  }, []);

  useEffect(() => {
    if (!isHovering) return;

    const slider = setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, 2200);

    return () => clearInterval(slider);
  }, [isHovering, heroSlides.length]);

  const previousSlide = () => {
    setActiveSlide(
      (current) => (current - 1 + heroSlides.length) % heroSlides.length
    );
  };

  const nextSlide = () => {
    setActiveSlide((current) => (current + 1) % heroSlides.length);
  };

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <small>NEW SEASON • 2027</small>

          <h1>
            Find your
            <br />
            <em>everyday</em> favorite.
          </h1>

          <p>
            Curated products, honest prices and fast delivery—all in one
            beautifully simple store.
          </p>

          <Link className="primary" to="/shop">
            Explore collection →
          </Link>
        </div>

        <div
          className="hero-visual"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          <img
            key={activeSlide}
            className="hero-slide-image"
            src={heroSlides[activeSlide].image}
            alt={heroSlides[activeSlide].alt}
            onError={(event) => {
              event.currentTarget.src =
                "https://placehold.co/1200x800?text=Shoppy+Collection";
            }}
          />

          <div className="hero-image-caption">
            <span>EXPLORE THE COLLECTION</span>
            <strong>{heroSlides[activeSlide].label}</strong>
          </div>

          <button
            type="button"
            className="hero-arrow hero-arrow-left"
            onClick={previousSlide}
            aria-label="Previous image"
          >
            ←
          </button>

          <button
            type="button"
            className="hero-arrow hero-arrow-right"
            onClick={nextSlide}
            aria-label="Next image"
          >
            →
          </button>

          <div className="hero-dots">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.label}
                type="button"
                className={activeSlide === index ? "active" : ""}
                onClick={() => setActiveSlide(index)}
                aria-label={`Show ${slide.label} image`}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <small>CURATED FOR YOU</small>
            <h2>Trending now</h2>
          </div>

          <Link to="/shop">View all →</Link>
        </div>

        <div className="grid">
          {products.slice(0, 8).map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>

        {!products.length && (
          <p className="empty">Our collection is being prepared. Please check back soon.</p>
        )}
      </section>
    </div>
  );
}
function Shop() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    api("/products").then(setProducts).catch(console.error);
  }, []);

  const shown = useMemo(
    () =>
      products.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [products, search, category]
  );

  const categories = ["All", ...new Set(products.map((p) => p.category))];

  return (
    <div className="page">
      <div className="page-title">
        <small>THE COLLECTION</small>
        <h1>Shop everything.</h1>
      </div>

      <div className="filters">
        <input
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid">
        {shown.map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>

      {!shown.length && (
        <p className="empty">No products match your search.</p>
      )}
    </div>
  );
}

function Cart() {
  const { items, update, remove, total } = useContext(CartContext);

  return (
    <div className="page cart">
      <div className="page-title">
        <small>YOUR BAG</small>
        <h1>Shopping cart.</h1>
        <p>{items.length} different item(s) in your bag.</p>
      </div>

      {!items.length ? (
        <div className="empty">
          <h2>Your cart is empty.</h2>
          <p>Discover something you will love.</p>
          <Link className="primary" to="/shop">
            Explore collection →
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map((item) => {
              const stock = Number(item.stock);
              const canIncrease =
                !Number.isFinite(stock) ||
                stock <= 0 ||
                item.quantity < stock;

              return (
                <article className="cart-row" key={item._id}>
                  <Link to={`/product/${item._id}`}>
                    <img src={imageFor(item)} alt={item.name} />
                  </Link>

                  <div className="cart-item-info">
                    <b>{item.name}</b>
                    <small>{money(item.price)} each</small>

                    <div className="cart-quantity">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name} quantity`}
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          update(item._id, item.quantity - 1)
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        aria-label={`Increase ${item.name} quantity`}
                        disabled={!canIncrease}
                        onClick={() =>
                          update(item._id, item.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-end">
                    <b>{money(item.price * item.quantity)}</b>

                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => remove(item._id)}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="cart-summary">
            <h3>Order summary</h3>

            <div>
              <span>Subtotal</span>
              <b>{money(total)}</b>
            </div>

            <div>
              <span>Delivery</span>
              <b>Free</b>
            </div>

            <hr />

            <div className="cart-total">
              <span>Total</span>
              <b>{money(total)}</b>
            </div>

            <Link className="primary" to="/checkout">
              Checkout securely →
            </Link>

            <Link className="cart-continue" to="/shop">
              ← Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}

function Checkout() {
  const { user } = useContext(AuthContext);
  const { items, total, clear } = useContext(CartContext);
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    fullName: "",
    street: "",
    city: "",
    postalCode: "",
    country: "India",
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user) return <Navigate to="/auth" replace />;
  if (!items.length) return <Navigate to="/shop" replace />;

  const loadRazorpay = () =>
    new Promise((resolve, reject) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => reject(
        new Error("Unable to load Razorpay checkout. Check your internet connection.")
      );

      document.body.appendChild(script);
    });

  const pay = async (e) => {
    e.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");

    try {
      // Send product IDs and quantities, NOT prices or client-calculated total.
      const result = await api("/payment/order", {
        method: "POST",
        body: {
          items: items.map((item) => ({
            productId: item._id,
            quantity: Number(item.quantity),
          })),
          address,
        },
      });

      if (!result?.order?.id || !result?.keyId) {
        throw new Error("Backend did not return the Razorpay order details.");
      }

      await loadRazorpay();

      const options = {
        key: result.keyId,
        amount: result.order.amount,
        currency: result.order.currency,
        name: "Shoppy",
        description: "Shoppy Store Purchase",
        order_id: result.order.id,

        prefill: {
          name: address.fullName,
          email: user.email || "",
        },

        theme: {
          color: "#B66A45",
        },

        handler: async (response) => {
          try {
            // Verify payment and update the SAME MongoDB order.
            const verification = await api("/payment/verify", {
              method: "POST",
              body: response,
            });

            if (!verification.verified) {
              throw new Error("Payment could not be verified.");
            }

            clear();
            navigate("/orders", {
              state: {
                paymentSuccess: true,
                message: "Payment successful! Your order has been placed.",
              },
            });
          } catch (err) {
            setError(
              err.message ||
              "Payment verification failed. Do not pay again until your payment status is checked."
            );
            setBusy(false);
          }
        },

        modal: {
          ondismiss: () => {
            setBusy(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        setError(
          response.error?.description ||
          "Payment failed. Please try again."
        );
        setBusy(false);
      });

      razorpay.open();
    } catch (err) {
      setError(err.message || "Unable to start payment.");
      setBusy(false);
    }
  };

  return (
    <div className="page checkout">
      <div className="page-title">
        <small>SECURE CHECKOUT</small>
        <h1>Delivery & payment.</h1>
      </div>

      <form onSubmit={pay}>
        <section>
          {Object.keys(address).map((key) => (
            <label key={key}>
              {key === "fullName"
                ? "Full name"
                : key === "postalCode"
                ? "Postal code"
                : key}

              <input
                required
                value={address[key]}
                onChange={(e) =>
                  setAddress({
                    ...address,
                    [key]: e.target.value,
                  })
                }
              />
            </label>
          ))}
        </section>

        <aside>
          <h3>Pay {money(total)}</h3>
          <p>
            Your payment is securely processed through Razorpay.
            Product prices are verified by our server before payment.
          </p>

          {error && <b className="error">{error}</b>}

          <button
            type="submit"
            disabled={busy}
            className="primary"
          >
            {busy ? "Processing..." : "Pay securely →"}
          </button>
        </aside>
      </form>
    </div>
  );
}




function Orders() {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      api("/orders/myorders")
        .then(setOrders)
        .catch((err) => setError(err.message));
    }
  }, [user]);

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="page">
      <div className="page-title">
        <small>YOUR ACCOUNT</small>
        <h1>My orders.</h1>
      </div>

      {error && <b className="error">{error}</b>}

      {!error && orders.length === 0 && (
        <p className="empty">You have no completed orders yet.</p>
      )}

      {orders.map((o) => (
        <article className="order" key={o._id}>
          <b>#{o._id.slice(-8).toUpperCase()}</b>
          <span>{o.status}</span>
          <b>{money(o.totalAmount)}</b>
          <small>
            {new Date(o.createdAt).toLocaleDateString()}
          </small>
        </article>
      ))}
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route
  path="/admin"
  element={
    <AdminRoute>
      <AdminDashboard />
    </AdminRoute>
  }
/>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/auth" element={<Navigate to="/login" replace />} />

        <Route path="/about" element={<About />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/orders" element={<Orders />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
