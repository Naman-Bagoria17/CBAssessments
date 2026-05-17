# CBApt: Professional Multi-Section Online Hiring & Assessment Platform

An enterprise-ready, dynamic online hiring and proctored assessment system designed to streamline technical talent acquisition. The platform allows hiring teams to create multi-section tests, invite candidates via secure expiration-tracked links, actively monitor exams with tab-switch proctoring, and review detailed candidates analytics in a beautiful administrative console.

---

## 📖 Table of Contents
1. [Product Overview](#-product-overview)
2. [Key Product Features](#-key-product-features)
3. [Technical Architecture](#-technical-architecture)
4. [Project Directory Structure](#-project-directory-structure)
5. [Local Development Setup](#-local-development-setup)
6. [Environment Variables Explained](#-environment-variables-explained)
7. [Bulk Upload CSV Templates](#-bulk-upload-csv-templates)
8. [Reviewer & Demo Mode (Temporary Bypass)](#-reviewer--demo-mode-temporary-bypass)
9. [Production Deployment Guidelines](#-production-deployment-guidelines)
10. [Future Scalability & Architectural Extensibility](#-future-scalability--architectural-extensibility)

---

## 🎯 Product Overview

### What the Platform Does
CBApt acts as a virtual exam center for candidate evaluations. Hiring teams no longer need to manage multiple separate platforms for aptitude questions, custom typing tests, or communication sections. This platform aggregates all evaluations into a single, cohesive, timed, and active-proctored test session.

### Who it is For
- **Recruiters and HR Managers:** To import massive groups of candidates, dispatch elegant email invitations in one click, and export spreadsheet results.
- **Engineering & Operations Leads:** To design specialized technical tests matching target roles.
- **Candidates:** To experience a sleek, responsive, and uninterrupted test portal that adapts cleanly across mobile, tablet, and desktop viewports.

### Core Product Workflow
```
[HR Admin Dashboard] ──> Imports Candidates CSV ──> dispatches Secure Email Invites
                                                                   │
                                                                   ▼
[Candidate Inbox] ─────> Clicks Unique Link ─────────> Authorizes Token Session
                                                                   │
                                                                   ▼
[Unified Runner] ──────> Reads Instructions ─────────> Executes timed sections
                                                                   │
                                                                   ▼
[Submission Log] ──────> Active Tab-Proctoring ──────> Dynamically Grades Attempt
                                                                   │
                                                                   ▼
[Analytics Page] ──────> Admin reviews scores ──────> Exports CB_Results.xlsx
```

---

## 🌟 Key Product Features

- **Unified Assessment Runner (`AssessmentRunner.jsx`):** Houses multiple sections (such as multiple-choice Aptitude questions and real-time Typing exercises) in a single uninterrupted exam session.
- **Typing Assessment Visualizer:** Features a real-time typing simulator that tracks letter-by-letter accuracy, corrects formatting discrepancies, and calculates dynamic **Words Per Minute (WPM)** and **Accuracy %** based on character-by-character validation.
- **Active Tab-Switch Proctoring Engine:** Monitors browser visibility states in real time. Candidates are alerted with premium warning toasts on the 1st and 2nd focus loss strikes. On the 3rd strike, the test is automatically submitted, marked as a violation, and the token is locked to enforce exam integrity.
- **Automated Candidate Inviter:** Resolves local system clock dependencies to dispatch timezone-aware (IST-formatted) deadlines, invitation links, and descriptive headings.
- **Dynamic Bulk Imports:** Administrators can upload CSV files of candidate pools and custom question banks in seconds with robust server-side validation.
- **Spreadsheet Analytics Export:** Generates custom Excel report sheets dynamically named using capitalized initials matching your environment's brand configuration (e.g. `CB_Results` for "California Burrito").
- **Responsive Fluid Layouts:** Standardized using harmonious custom color tokens, modern typography, generous mobile margins, stackable grids, and responsive alignments that never overflow.

---

## 🏗️ Technical Architecture

The codebase utilizes a decoupled, portable MERN (MongoDB, Express, React, Node) architecture:

```
┌─────────────────────────────────┐      HTTP REST Requests      ┌────────────────────────────────┐
│   Vite React Frontend Client    │ ───────────────────────────> │    Node Express Backend API    │
│  - Tailwind CSS Styling System  │ <─────────────────────────── │  - JWT Auth / Mongoose Models  │
│  - Axios Client Requests        │     Secure JSON Responses    └────────────────────────────────┘
└─────────────────────────────────┘                                              │
                                                                                 ▼
                                                                 ┌────────────────────────────────┐
                                                                 │      MongoDB / Nodemailer      │
                                                                 │  - Compound Database Indexes   │
                                                                 │  - SMTP Transport Delivery     │
                                                                 └────────────────────────────────┘
```

### 1. Frontend Architecture
- **Compilation & Bundling:** Driven by **Vite** (Vite v8+), providing near-instant compiling, lightning-fast Hot Module Replacement (HMR), and clean production-ready chunks.
- **Design System:** Structured entirely with Vanilla CSS styling utilizing tailored utility classes and premium custom layout containers. Avoids styling boilerplate and presents a highly responsive visual experience.
- **State Management:** Uses React lifecycle hooks (`useState`, `useEffect`, `useRef`, `useCallback`) alongside local storage session validation.
- **Route Guarding:** Protects endpoints using programmatic React Router components that evaluate token signatures and admin permissions.

### 2. Backend Architecture
- **Runtime Environment:** Node.js running a modular Express.js web server.
- **Database Layer:** MongoDB with schemas defined via Mongoose. Features compound unique database indexes in `Attempt.js` to enforce data integrity and prevent multiple candidates from submitting multiple exams.
- **Authorization & Authentication:** Uses JSON Web Tokens (JWT) signed via centralized environment variables. Features a `verifyLimiter` to protect validation endpoints against brute-force attacks.
- **Mailing Engine:** Powered by `nodemailer` with dynamic transport options, enabling custom corporate SMTP configurations or a standard Gmail fallback.
- **Programmatic Directory Handlers:** Programmatically checks and creates destination folders (such as upload directories) at boot, eliminating crash risks due to folders not existing after cloning.

---

## 📂 Project Directory Structure

```
CBApt/
├── backend/
│   ├── config/             # DB initialization and environment registry exports
│   ├── controllers/        # Core business logic (attempts, auth, candidates, tests)
│   ├── middlewares/        # JWT validators and global error handling
│   ├── models/             # Mongoose schemas with compound database indexes
│   ├── routes/             # Express API endpoints
│   ├── utils/              # Email templates, SMTP handlers, and seed tasks
│   ├── uploads/            # Dynamic file storage folder (Git-preserved via .gitkeep)
│   ├── .env.example        # Reference configurations template
│   └── server.js           # Server bootstrapper and programmatic folder verifier
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable premium elements (Cards, Buttons, Inputs, Navbars)
│   │   ├── config/         # Centralized frontend environment exports
│   │   ├── pages/          # Primary app pages (Home, candidate panels, admin panel)
│   │   │   └── candidate/  # Instructions, Runner, and modular assessment sections
│   │   ├── services/       # Centralized Axios API request configuration
│   │   ├── App.jsx         # Client-side router mappings
│   │   └── index.css       # Core typography, HSL color tokens, and custom scrollbars
│   ├── index.html          # HTML entry point (supports dynamic Vite environment injects)
│   └── .env.example        # Reference configurations template
│
└── README.md               # Product and developer handbook
```

---

## 🔧 Local Development Setup

### 1. Prerequisite Installations
- Ensure you have [Node.js](https://nodejs.org/) installed (v16.x or higher is recommended).
- Ensure [MongoDB](https://www.mongodb.com/try/download/community) is running locally on port `27017` (URI: `mongodb://127.0.0.1:27017`) or prepare a connection string for MongoDB Atlas.

### 2. Setting Up the Backend
1. Open your terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install the server dependencies:
   ```bash
   npm install
   ```
3. Copy the example environment template to create your active `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Open the newly created `.env` file in your text editor and populate the variables (see the [Environment Variables Explained](#-environment-variables-explained) section below).
5. Start the backend development server:
   ```bash
   npm run dev
   ```
   *Note: On startup, the server programmatically scans for the presence of the `uploads/` directory and creates it recursively if missing. It also reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`, hashes the credentials using bcrypt, and auto-seeds the admin account if it does not already exist in the database.*

### 3. Setting Up the Frontend
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install the client-side dependencies:
   ```bash
   npm install
   ```
3. Copy the example environment template to create your active `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Start the frontend Vite development server:
   ```bash
   npm run dev
   ```
5. Open your web browser and navigate to `http://localhost:5173`.

---

## ⚙️ Environment Variables Explained

To ensure full system portability across different development environments, all configurations have been generalized.

### Frontend Configurations (`frontend/.env`)
- `VITE_API_URL`: The backend server's base URL (e.g., `http://localhost:5000`) used by Axios.
- `VITE_COMPANY_NAME`: The company branding name displayed in headers, navigation, and success pages (e.g., `California Burrito`).
- `VITE_APP_TITLE`: The sub-header shown on the welcome landing screen (e.g., `Hiring Assessments`).
- `VITE_APP_DESCRIPTION`: Binds dynamically to the HTML meta description tag to ensure clean SEO and page previews.
- `VITE_SUPPORT_EMAIL`: The support email address shown to candidates if they experience test difficulties or focus violations.

### Backend Configurations (`backend/.env`)
- `PORT`: The local port the Express server binds to (default: `5000`).
- `NODE_ENV`: Set to `development` for developer modes, or `production` to secure and hide detailed error callstacks.
- `MONGO_URI`: The connection URI for the MongoDB instance (default: `mongodb://127.0.0.1:27017/cbapt`).
- `JWT_SECRET`: The secret key utilized to sign JWT tokens. Replace with a long cryptographically strong random string in production.
- `FRONTEND_URL`: The base URL of the frontend client (default: `http://localhost:5173`), used to assemble unique candidate invite links.
- `ADMIN_EMAIL`: The email address utilized to access the admin portal and seed the initial admin account.
- `ADMIN_PASSWORD`: The password utilized to seed the initial admin account (ignored while Review Mode is active).
- `COMPANY_NAME`: Generalized company brand name used inside automated email invite signatures.
- `EMAIL_FROM_NAME`: The name shown in candidates' inboxes as the sender (e.g., `California Burrito Assessments`).
- `SUPPORT_EMAIL`: The support email referenced in candidate portals and error pages.
- `UPLOAD_DIR`: The portable path (relative or absolute) utilized to temporarily store uploaded CSV candidate and question files.

#### Email / Nodemailer SMTP Configuration
The backend mail utility automatically checks for custom SMTP host configurations:
```env
# Custom SMTP Host Integration (e.g., AWS SES, Mailgun, SendGrid)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your_sender_address@gmail.com
EMAIL_PASS=your_16_character_app_password

# Fallback direct service (if EMAIL_HOST is left empty)
EMAIL_SERVICE=gmail
```
*Tip: If utilizing Gmail, ensure you have enabled **2-Step Verification** on your Google Account, then generate a 16-character **App Password** to paste into the `EMAIL_PASS` field.*

---

## 📊 Bulk Upload CSV Templates

The administrative console supports CSV uploads to save time. Make sure your files utilize the exact headers listed below.

### 1. Candidate Import Template (`sample_candidates.csv`)
Save a file with the following columns:
```csv
name,email
John Doe,john.doe@example.com
Jane Smith,jane.smith@example.com
```

### 2. Questions Import Template (`sample_questions.csv`)
Save a file with the following columns (options must be comma-separated):
```csv
text,options,correctAnswer,sectionType
What is the primary capital of France?,Paris,London,Berlin,Rome,Paris,Aptitude
Name the process where plants synthesize food.,Photosynthesis,Respiration,Osmosis,Photosynthesis,Aptitude
```

---

## 🔒 Reviewer & Demo Mode (Temporary Bypass)

For reviewing and demonstration purposes, **Passwordless Review Mode** has been enabled on the Admin Login portal:
- **How it works:** When entering the email address matching the `ADMIN_EMAIL` configured in the backend `.env` file, the password is bypassed. 
- **Security Isolation:** All secure session structures, JWT tokens, cookies, auth middlewares, and admin dashboard protected endpoints remain completely unchanged and active.
- **Easy Reversion:** To toggle production secure credential login back on, simply set the `TEMP_REVIEW_MODE` constant to `false` in both:
  - Backend: [authController.js](file:///c:/Users/naman/OneDrive/Desktop/Projects/CBApt/backend/controllers/authController.js#L14)
  - Frontend: [AdminLogin.jsx](file:///c:/Users/naman/OneDrive/Desktop/Projects/CBApt/frontend/src/pages/admin/AdminLogin.jsx#L18)

---

## 📦 Production Deployment Guidelines

When launching CBApt to a production environment (such as AWS EC2, Heroku, or DigitalOcean), ensure you fulfill these requirements:

### 1. Rate-Limit Adjustments for Group Testing
- The backend features a global rate limit of 100 requests per 15 minutes.
- **The NAT Proxy Caveat:** If multiple candidates take the assessment simultaneously from the *same physical room* (e.g., sharing a single corporate office NAT IP address), they share the same external IP.
- **The Production Fix:** To prevent candidates from hitting the rate limiter and getting blocked, elevate the global rate limit parameter (e.g., `max: 1000`) inside [server.js](file:///c:/Users/naman/OneDrive/Desktop/Projects/CBApt/backend/server.js#L38) before deploying to production.

### 2. Frontend Assets Hosting
- Run the production build inside the `frontend` folder:
  ```bash
  npm run build
  ```
- This compiles all React, Vanilla CSS, and JS components into highly optimized static files inside `/frontend/dist`.
- Host these static files using a high-performance web server like **Nginx**, or deploy them to an object storage bucket (e.g., **AWS S3** connected to **CloudFront** CDN) for maximum speed.

### 3. Backend API Process Management
- Host the backend Node Express app using a process manager like **PM2** to guarantee automatic restarts on crashes:
  ```bash
  pm2 start server.js --name cbapt-backend
  ```
- Set `NODE_ENV=production` inside your production environment settings to turn off detailed stack traces.
- Install an SSL certificate (using **Let's Encrypt**) on your server or load balancer to enforce secure HTTPS connections.

---

## 🚀 Future Scalability & Architectural Extensibility

The platform features a modular design that makes expanding its capabilities straightforward:

### 1. Adding New Assessment Section Types (e.g., Coding)
To add a new section, such as a code compiler:
1. Create a new React component file inside `/frontend/src/pages/candidate/sections` (e.g., `CodingSection.jsx`).
2. Map the new section inside the central runner switch-case block inside [AssessmentRunner.jsx](file:///c:/Users/naman/OneDrive/Desktop/Projects/CBApt/frontend/src/pages/candidate/AssessmentRunner.jsx).
3. The server will dynamically load and parse results submitted under this section type without requiring schema migrations, thanks to Mongoose's dynamic `Mixed` results data model in `Attempt.js`.

### 2. Expanding Proctoring Indicators
The tab-switching tracker can be extended to support camera-based proctoring or microphone decibel level logs. The results schema already accommodates custom payload structures, allowing you to append new tracking fields easily.
