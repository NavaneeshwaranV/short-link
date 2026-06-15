# SmartLink - URL Shortener with Advanced Analytics

## Overview

SmartLink is a production-ready full-stack URL Shortener application built using React, Node.js, Express, and MongoDB.

The platform enables users to generate shortened URLs, create custom aliases, generate QR codes, monitor link performance through detailed analytics, and manage URLs through an interactive dashboard.

The application supports both guest users and authenticated users while providing real-time click tracking, device insights, browser analytics, geolocation reporting, link expiration management, and bulk URL shortening.

---

## Features

### Authentication

* User Registration
* User Login
* JWT-based Authentication
* Password Hashing using bcrypt

### URL Management

* Create Short URLs
* Custom URL Aliases
* Edit and Delete URLs
* Link Expiration Support
* Active and Expired Link Tracking

### QR Code Generation

* Automatic QR Code Creation
* Downloadable QR Codes
* Shareable QR Assets

### Analytics

* Total Click Tracking
* Daily Click Analytics
* Monthly Click Analytics
* Device Analytics
* Browser Analytics
* Geolocation Analytics

### Bulk URL Shortening

* CSV Upload Support
* Bulk URL Creation
* Batch Processing

### Dashboard

* Total Links
* Total Clicks
* Active Links
* Expired Links
* Analytics Charts
* URL Management Table

### Responsive Design

* Mobile Friendly
* Tablet Friendly
* Desktop Optimized
* Tailwind CSS UI

---

# Tech Stack

## Frontend

* React.js
* React Router DOM
* Axios
* Tailwind CSS
* Recharts

## Backend

* Node.js
* Express.js

## Database

* MongoDB
* Mongoose

## Authentication

* JWT
* bcrypt

## Additional Packages

```bash
npm install qrcode
npm install geoip-lite
npm install useragent
npm install multer
npm install csv-parser
```

---

# Project Architecture

```text
Visitor Request
       |
       v
GET /:shortCode
       |
       v
Check URL Validity
       |
       +---- Expired --> Error Page
       |
       v
Collect Analytics
       |
       +---- IP Address
       +---- Browser
       +---- Device
       +---- Geolocation
       |
       v
Store Analytics
       |
       v
Increase Click Count
       |
       v
Redirect To Original URL
       |
       v
Dashboard Analytics Update
```

---

# Folder Structure

```text
smartlink/
│
├── client/
│
│   ├── public/
│   │
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Analytics.jsx
│   │   │   ├── CreateURL.jsx
│   │   │   └── BulkUpload.jsx
│   │   │
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── UrlCard.jsx
│   │   │   ├── QRCodeCard.jsx
│   │   │   ├── StatsCard.jsx
│   │   │   └── Charts.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   │
│   │   ├── utils/
│   │   │   └── validation.js
│   │   │
│   │   ├── App.jsx
│   │   └── main.jsx
│
├── server/
│   │
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── urlController.js
│   │   └── analyticsController.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Url.js
│   │   └── Analytics.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── urlRoutes.js
│   │   └── analyticsRoutes.js
│   │
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   │
│   ├── utils/
│   │   ├── generateShortCode.js
│   │   ├── qrGenerator.js
│   │   └── csvParser.js
│   │
│   ├── app.js
│   ├── server.js
│   └── .env
│
├── README.md
└── architecture.png
```

---

# Database Design

## User Collection

```json
{
  "_id": "",
  "name": "",
  "email": "",
  "password": "",
  "createdAt": ""
}
```

## URL Collection

```json
{
  "_id": "",
  "userId": "",
  "originalUrl": "",
  "shortCode": "",
  "customAlias": "",
  "qrCode": "",
  "clickCount": 0,
  "expiryDate": "",
  "createdAt": ""
}
```

## Analytics Collection

```json
{
  "_id": "",
  "urlId": "",
  "ipAddress": "",
  "country": "",
  "city": "",
  "browser": "",
  "device": "",
  "visitedAt": ""
}
```

---

# API Documentation

## Authentication

### Register

```http
POST /api/auth/register
```

Request

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "123456"
}
```

### Login

```http
POST /api/auth/login
```

---

## URL APIs

### Create URL

```http
POST /api/url/create
```

### Get All URLs

```http
GET /api/url/all
```

### Delete URL

```http
DELETE /api/url/:id
```

### Redirect URL

```http
GET /:shortCode
```

---

## Analytics APIs

### Get Analytics

```http
GET /api/analytics/:urlId
```

---

# Dashboard Modules

## Sidebar

* Dashboard
* Create URL
* Analytics
* Bulk Upload
* Settings
* Logout

## Statistics Cards

* Total Links
* Total Clicks
* Active Links
* Expired Links

## Charts

* Daily Clicks
* Monthly Clicks
* Device Distribution
* Browser Distribution
* Country Distribution

---

# Environment Variables

```env
PORT=5000

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secret_key

BASE_URL=http://localhost:5000
```

---

# Installation

Clone the repository

```bash
git clone <repository-url>
```

Install frontend dependencies

```bash
cd client
npm install
```

Install backend dependencies

```bash
cd ../server
npm install
```

Run development environment

```bash
npm run dev
```

Build production bundle

```bash
npm run build
```

Start production server

```bash
npm run start
```

---

# Deployment

## Frontend

Deploy using:

* Vercel
* Netlify

## Backend

Deploy using:

* Render
* Railway
* DigitalOcean
* AWS EC2

## Database

Use MongoDB Atlas for cloud database hosting.

---

# Future Enhancements

* Team Collaboration
* URL Password Protection
* Custom Domains
* Link Scheduling
* Export Analytics Reports
* Email Notifications
* Dark Mode Support

---

# License

This project is open-source and available under the MIT License.
