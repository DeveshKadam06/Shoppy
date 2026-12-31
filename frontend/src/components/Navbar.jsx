
import React, { useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { CartContext } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useContext(AuthContext);
  const { count } = useContext(CartContext);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const closeMenus = () => {
    setProfileOpen(false);
    setMobileOpen(false);
  };

  const handleLogout = () => {
    logout();
    closeMenus();
    navigate("/");
  };

  return (
    <header className="site-header">
      <div className="navbar">
        <Link to="/" className="brand" aria-label="Shoppy home" onClick={closeMenus}>
          <img
            src="/shoppy-logo.png"
            alt="Shoppy"
            className="brand-logo"
            onError={(event) => {
              event.currentTarget.style.display = "none";
              event.currentTarget.nextElementSibling.style.display = "inline";
            }}
          />
          <span className="brand-fallback">
            SHOPPY<span>.</span>
          </span>
        </Link>

        <button
          type="button"
          className={`mobile-menu-toggle ${mobileOpen ? "is-open" : ""}`}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`nav-links ${mobileOpen ? "mobile-open" : ""}`}>
          <NavLink to="/" end onClick={closeMenus}>Home</NavLink>
          <NavLink to="/shop" onClick={closeMenus}>Shop</NavLink>
          <NavLink to="/about" onClick={closeMenus}>Our Story</NavLink>
          {user && (
            <NavLink to="/orders" onClick={closeMenus}>My Orders</NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <Link to="/cart" className="cart-link" onClick={closeMenus}>
            <span className="cart-link-label">Bag</span>
            <span className="cart-count">{count}</span>
          </Link>

          {user ? (
            <div className="profile-menu" ref={profileRef}>
              <button
                type="button"
                className="profile-trigger"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((open) => !open)}
              >
                <span className="profile-avatar">
                  {user.name?.charAt(0)?.toUpperCase() || "U"}
                </span>
                <span className="profile-name">My Account</span>
                <span className={`profile-chevron ${profileOpen ? "rotated" : ""}`}>
                  ⌄
                </span>
              </button>

              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="profile-dropdown-user">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </div>

                  <Link to="/profile" onClick={closeMenus}>My Profile</Link>
                  <Link to="/orders" onClick={closeMenus}>My Orders</Link>

                  {user.role === "admin" && (
                    <Link to="/admin" onClick={closeMenus}>
                      Admin Dashboard
                    </Link>
                  )}

                  <button
                    type="button"
                    className="profile-logout"
                    onClick={handleLogout}
                  >
                    Log out <span>↗</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="nav-login" onClick={closeMenus}>
              Sign in <span>↗</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
