# Shoppy — Full-Stack E-Commerce Platform

A full-stack e-commerce application built using the MERN stack. Shoppy provides a complete online shopping experience with user authentication, product browsing, cart management, checkout, payment integration and an admin dashboard for managing products and orders.

## Live Demo

| Service | Link |
|---|---|
| Live Website | https://shoppy-sooty.vercel.app/shop |
| Backend API | https://shoppy-62h4.onrender.com |
| GitHub Repository | https://github.com/DeveshKadam06/Shoppy |

> **Payment note:** Razorpay is configured for test-mode integration. Do not use this project to accept real payments until the payment workflow has been fully tested and reviewed.

## Screenshots

### 1. Homepage
![Shoppy Homepage](./screenshots/01-homepage.png)

### 2. Shop Page
![Shoppy Shop Page](./screenshots/02-shop-page.png)

### 3. Footer
![Shoppy Footer](./screenshots/03-footer.png)

### 4. My Orders
![Shoppy My Orders](./screenshots/04-myorders.png)

### 5. Shopping Cart
![Shoppy Shopping Cart](./screenshots/05-shoppingCart.png)

### 6. Delivery and Payment
![Shoppy Delivery and Payment](./screenshots/06-deilvery%26payment.png)

### 7. Payment Page
![Shoppy Payment Page](./screenshots/07-paymentPage.png)

### 8. Admin Dashboard
![Shoppy Admin Dashboard](./screenshots/08-adminDashboard.png)

### 9. Product Management
![Shoppy Product Management](./screenshots/09-productManagement.png)

### 10. Order Management
![Shoppy Order Management](./screenshots/10-orderManagement.png)

### 11. User and Customer Management
![Shoppy User and Customer Management](./screenshots/11-user_customerManagement.png)

### 12. Registration Page
![Shoppy Registration Page](./screenshots/12-registerPage.png)

## Features

### Customer Features
- User registration and login.
- Email OTP verification.
- Browse products and view product details.
- Shopping cart and quantity management.
- Checkout and order placement.
- Razorpay payment integration in test mode.
- View personal orders and order status.

### Admin Features
- Admin-protected dashboard.
- Add, edit and delete products.
- Upload and manage product images.
- View and manage customer orders.
- Update order status.
- View dashboard analytics.

### Backend Features
- REST API built using Express.js.
- MongoDB database using Mongoose.
- Password hashing and JWT authentication.
- Role-based access control.
- Cloudinary image uploads.
- Nodemailer email notifications.
- Razorpay payment integration.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, React Router, CSS, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Image Storage | Cloudinary, Multer |
| Email | Nodemailer, Gmail SMTP |
| Payments | Razorpay |
| API Testing | Postman |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## System Architecture

```text
                 CUSTOMER / ADMIN
                         |
                         v
                React Frontend
                   (Vercel)
                         |
                    REST API
                         |
                         v
                Express Backend
                   (Render)
                  /    |     \
                 /     |      \
                v      v       v
           MongoDB  Cloudinary Razorpay
            Atlas    Images    Payments
                         |
                         v
                    Nodemailer
                  Email Service
```

## Project Structure

```text
Shoppy/
├── backend/
│   ├── config/
│   ├── controller/
│   ├── middleware/
│   ├── model/
│   ├── routes/
│   ├── utils/
│   ├── index.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── .env.example
│
├── postman/
├── screenshots/
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm.
- MongoDB Atlas account.
- Cloudinary account.
- Razorpay test account.
- Gmail App Password for email functionality.

### 1. Clone the repository

```bash
git clone https://github.com/DeveshKadam06/Shoppy.git
cd Shoppy
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder using `.env.example` as a reference. Add your own credentials locally.

Start the backend:

```bash
npm run dev
```

### 3. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` folder using `.env.example` as a reference.

Start the frontend:

```bash
npm start
```

The frontend should be available at `http://localhost:3000` and the backend at `http://localhost:5000`, subject to your local configuration.

## Environment Variables

### Backend

Refer to `backend/.env.example` for the exact variable names. The configuration includes:

- Server port.
- MongoDB connection string.
- JWT secret.
- Cloudinary credentials.
- Email credentials.
- Razorpay test keys and webhook secret.

### Frontend

Refer to `frontend/.env.example` for the exact variable names, including the backend API URL and Razorpay public test key.

**Never commit `.env` files, passwords, private API keys, JWT secrets or database connection strings.**

## API Overview

The backend exposes REST API routes for:

- Authentication and users.
- Products.
- Orders.
- Payments.
- Analytics and administration.

Use the Postman collection in the `postman/` directory to explore and test the available endpoints. Refer to the backend route files for the exact HTTP methods and paths.

## Payment Integration

Shoppy integrates Razorpay for payment processing.

The payment workflow is intended to:
1. Create an order.
2. Initiate a Razorpay payment.
3. Verify payment signatures on the backend.
4. Process payment webhook events.
5. Update the order payment status.

The current project is configured for test-mode integration. Payment and inventory edge cases should be tested before any production use.

## Security

- Passwords are hashed before storage.
- Protected routes use JWT authentication.
- Admin operations use role-based authorization.
- Secrets are kept in environment variables.
- Payment verification is handled by the backend.

## Future Improvements

- Automated backend and frontend tests.
- More advanced product search and recommendations.
- Improved order tracking.
- Production payment and webhook hardening.
- Performance and accessibility improvements.

## Author

**Devesh Kadam**

- GitHub: https://github.com/DeveshKadam06

---

*Built as a full-stack e-commerce development project using the MERN stack.*
