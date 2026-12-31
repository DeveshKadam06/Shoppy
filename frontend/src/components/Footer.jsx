
import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-topline">
        <span>THE SHOPPY EXPERIENCE</span>
        <span>THOUGHTFULLY SELECTED. SIMPLY SHOPPY.</span>
      </div>

      <div className="footer-main">
        <div className="footer-brand-column">
          <Link to="/" className="footer-brand">
            <img
              src="/shoppy-logo.png"
              alt="Shoppy"
              onError={(event) => {
                event.currentTarget.style.display = "none";
                event.currentTarget.nextElementSibling.style.display = "inline";
              }}
            />
            <span className="footer-brand-fallback">
              SHOPPY<span>.</span>
            </span>
          </Link>

          <h2>
            A little more
            <br />
            <em>joy in every day.</em>
          </h2>

          <p>
            Discover thoughtfully selected essentials and make
            everyday shopping feel a little more special.
          </p>

          <Link to="/shop" className="footer-shop-link">
            Explore the collection <span>↗</span>
          </Link>
        </div>

        <div className="footer-column">
          <span className="footer-column-label">DISCOVER</span>
          <h4>Explore</h4>
          <Link to="/">Home</Link>
          <Link to="/shop">Shop all</Link>
          <Link to="/about">Our story</Link>
        </div>

        <div className="footer-column">
          <span className="footer-column-label">YOUR SHOPPY</span>
          <h4>Your account</h4>
          <Link to="/profile">My profile</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/cart">Shopping bag</Link>
          <Link to="/login">Sign in / Register</Link>
        </div>

        <div className="footer-column footer-help-column">
          <span className="footer-column-label">NEED TO KNOW</span>
          <h4>Information</h4>
          <p>
            Have a question about your shopping experience?
            Visit your account to keep track of your orders.
          </p>
          <Link to="/about">Learn about Shoppy <span>↗</span></Link>
        </div>
      </div>

      <div className="footer-trust-row">
        <div>
          <span className="footer-trust-icon">✳</span>
          <span>Thoughtfully selected</span>
        </div>
        <div>
          <span className="footer-trust-icon">◇</span>
          <span>Simple shopping experience</span>
        </div>
        <div>
          <span className="footer-trust-icon">↗</span>
          <span>Made for everyday living</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} SHOPPY. ALL RIGHTS RESERVED.</span>
        <span>DESIGNED FOR EVERYDAY LIVING.</span>
        <Link to="/shop">BACK TO SHOPPING ↑</Link>
      </div>
    </footer>
  );
}
