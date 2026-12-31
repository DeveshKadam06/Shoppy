
import React from "react";
import { Link } from "react-router-dom";

export default function About() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <span className="account-eyebrow">OUR STORY</span>
        <h1>Good shopping should feel <em>simple.</em></h1>
        <p>
          Shoppy is an ecommerce project built around a simple idea:
          finding everyday products should be convenient, clear and enjoyable.
        </p>
        <Link to="/shop" className="about-cta">Explore the collection →</Link>
      </section>

      <section className="about-content">
        <div>
          <span className="account-eyebrow">WHAT WE BELIEVE</span>
          <h2>A better everyday shopping experience.</h2>
        </div>
        <p>
          We bring products together in one easy-to-use store, with
          straightforward product information, a simple cart and secure
          checkout integration.
        </p>
      </section>

      <section className="about-values">
        <article>
          <span>01</span>
          <h3>Simple discovery</h3>
          <p>Browse products and find what you need without unnecessary steps.</p>
        </article>
        <article>
          <span>02</span>
          <h3>Clear information</h3>
          <p>View product details, prices and availability before ordering.</p>
        </article>
        <article>
          <span>03</span>
          <h3>Convenient checkout</h3>
          <p>Enjoy a streamlined checkout experience with Razorpay integration.</p>
        </article>
      </section>

      <section className="about-note">
        <span className="account-eyebrow">ABOUT THIS PROJECT</span>
        <h2>Built as a full-stack ecommerce experience.</h2>
        <p>
          Shoppy is a portfolio project demonstrating frontend development,
          backend APIs, database integration, authentication, image hosting
          and payment gateway integration.
        </p>
      </section>
    </main>
  );
}
