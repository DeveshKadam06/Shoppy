
import React, { useContext } from "react";
import { Link } from "react-router-dom";
import { CartContext } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

export default function ProductCard({ product }) {
  const { add } = useContext(CartContext);
  const { showToast } = useToast();

  const image =
    typeof product.imageUrl === "string" && product.imageUrl.trim()
      ? product.imageUrl
      : "https://placehold.co/700x700/f2eee8/77736b?text=Shoppy";

  const inStock = Number(product.stock) > 0;

  const handleAdd = () => {
    if (!inStock) return;

    add(product);
    showToast(`${product.name} added to your cart.`);
  };

  return (
    <article className="product-card">
      <Link
        to={`/product/${product._id}`}
        className="product-image-wrap"
        aria-label={`View ${product.name}`}
      >
        <img
          src={image}
          alt={product.name}
          className="product-image"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src =
              "https://placehold.co/700x700/f2eee8/77736b?text=Image+Unavailable";
          }}
        />

        <span className="product-view">
          Discover product <span>↗</span>
        </span>

        {!inStock && (
          <span className="product-stock-badge">Currently unavailable</span>
        )}
      </Link>

      <div className="product-info">
        <span className="product-category">
          {product.category || "SHOPPY COLLECTION"}
        </span>

        <Link to={`/product/${product._id}`} className="product-title-link">
          <h3>{product.name}</h3>
        </Link>

        <div className="product-card-bottom">
          <strong>{money(product.price)}</strong>

          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            aria-label={`Add ${product.name} to cart`}
          >
            {inStock ? (
              <>Add to bag <span>+</span></>
            ) : (
              "Sold out"
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
