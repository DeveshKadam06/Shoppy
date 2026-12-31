
import React, { useContext } from "react";
import { Link, Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function Profile() {
  const { user } = useContext(AuthContext);

  if (!user) return <Navigate to="/login" replace />;

  const initials = user.name
    ?.trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="profile-page">
      <div className="profile-page-heading">
        <span className="account-eyebrow">YOUR ACCOUNT</span>
        <h1>My profile.</h1>
      </div>

      <section className="profile-card">
        <div className="profile-large-avatar">{initials || "U"}</div>
        <div className="profile-details">
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <span className="profile-role">
            {user.role === "admin" ? "Administrator" : "Shoppy Customer"}
          </span>
        </div>
      </section>

      <div className="profile-shortcuts">
        <Link to="/orders">
          <span>📦</span>
          <div>
            <strong>My orders</strong>
            <small>View your order history and payment status.</small>
          </div>
          <span>→</span>
        </Link>

        <Link to="/shop">
          <span>🛍️</span>
          <div>
            <strong>Continue shopping</strong>
            <small>Explore the latest products.</small>
          </div>
          <span>→</span>
        </Link>
      </div>
    </main>
  );
}
