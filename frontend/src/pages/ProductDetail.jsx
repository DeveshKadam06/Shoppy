
import React, { useContext, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { CartContext } from "../context/CartContext";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const imageFallback = "https://placehold.co/700x700?text=Shoppy";

export default function ProductDetail() {
  const { id } = useParams();
  const { add } = useContext(CartContext);

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    api(`/products/${id}`)
      .then((data) => {
        if (active) setProduct(data);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load product.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleAddToCart = () => {
    if (!product || Number(product.stock) < quantity) return;

    add(product, quantity);
    setToast(`${product.name} added to your cart successfully!`);
  };

  if (loading) {
    return <div className="page product-loading">Loading product...</div>;
  }

  if (error || !product) {
    return (
      <div className="page product-loading">
        <h2>Product unavailable</h2>
        <p>{error || "We could not find this product."}</p>
        <Link to="/shop" className="primary">
          Back to shop
        </Link>
      </div>
    );
  }

  const image =
    typeof product.imageUrl === "string" && product.imageUrl.trim()
      ? product.imageUrl
      : imageFallback;

  return (
    <div className="page product-detail-page">
      {toast && (
        <div className="success-toast" role="status">
          <span className="toast-check">✓</span>
          <span>{toast}</span>
        </div>
      )}

      <div className="product-detail-layout">
        <div className="product-detail-image">
          <img
            src={image}
            alt={product.name}
            onError={(event) => {
              event.currentTarget.src = imageFallback;
            }}
          />
        </div>

        <div className="product-detail-info">
          <span className="product-category">
            {product.category}
          </span>

          <h1>{product.name}</h1>

          <div className="product-detail-price">
            {money(product.price)}
          </div>

          <p className="product-description">
            {product.description}
          </p>

          <p className={product.stock > 0 ? "stock-available" : "stock-unavailable"}>
            {product.stock > 0
              ? `${product.stock} items available`
              : "Currently out of stock"}
          </p>

          {Number(product.stock) > 0 && (
            <div className="quantity-control">
              <span>Quantity</span>
              <div>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  −
                </button>

                <strong>{quantity}</strong>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Number(product.stock), q + 1)
                    )
                  }
                  disabled={quantity >= Number(product.stock)}
                >
                  +
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={Number(product.stock) <= 0}
            className="primary product-add-button"
            onClick={handleAddToCart}
          >
            {Number(product.stock) > 0
              ? "Add to cart →"
              : "Out of stock"}
          </button>

          <div className="product-detail-notes">
            <p>✓ Secure checkout with Razorpay</p>
            <p>✓ Product prices verified by our server</p>
            <p>✓ Order tracking available after purchase</p>
          </div>

          <Link to="/shop" className="back-to-shop">
            ← Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
