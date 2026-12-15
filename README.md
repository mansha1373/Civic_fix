# CivicFix – Citizen Issue Reporting Platform

CivicFix is a web-based platform that enables citizens to report civic issues such as potholes, damaged roads, waste accumulation, and drainage problems. It helps streamline complaint reporting and makes civic issue tracking more accessible.

## Tech Stack

**Frontend**
- React.js
- Vite
- JavaScript
- Tailwind CSS

**Backend**
- Node.js
- Express.js
- MongoDB Atlas
- JWT Authentication
- Google OAuth 2.0

**Additional Integrations**
- Google Sign-In
- Cloudinary (complaint image uploads)

## Features

- **User Authentication:** Register and log in using email/password.
- **Google Authentication:** Secure sign-in using Google OAuth 2.0.
- **Issue Reporting:** Submit civic complaints with descriptions and relevant details.
- **Complaint Tracking:** Track submitted complaints through the dashboard.
- **Interactive Map:** Explore civic improvement data across different sectors.
- **Responsive UI:** Accessible interface for different screen sizes.

## Project Structure

```text
Civic_fix/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── ...
├── public/
├── src/
│   ├── auth/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── pages/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── package.json
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18 or later
- npm
- MongoDB Atlas account
- Google Cloud project

### 1. Clone the Repository

```bash
git clone https://github.com/mansha1373/Civic_fix.git
cd Civic_fix
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Frontend Environment

Create a `.env` file in the project root:

```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

### 4. Configure Backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory. Configure the required environment variables using `backend/.env.example`.

Make sure to configure:
- MongoDB Atlas connection string
- Google OAuth Client ID
- Cloudinary credentials (if image uploads are enabled)

### 5. Start the Backend

From the `backend` directory:

```bash
npm run dev
```

### 6. Start the Frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually `http://localhost:5173` or `http://localhost:5174`.

## Google OAuth Configuration

CivicFix supports Google Sign-In through Google OAuth 2.0.

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select your Google Cloud project.
3. Configure the OAuth consent screen.
4. Create an OAuth Client ID with the Web Application