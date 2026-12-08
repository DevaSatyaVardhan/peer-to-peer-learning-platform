# Peer Learning Platform

A web application for students to share learning videos, browse and search
department content, interact through likes and comments, and use an AI tutor
with chat and document/image uploads.

## Technology

- **Backend:** Java 17, Spring Boot, Spring Security, Spring Data JPA, MySQL
- **Frontend:** React, Vite, Tailwind CSS
- **AI:** Google Gemini via Spring AI; optional Tavily web search

## Project layout

```text
backend/         Spring Boot API
database/        SQL schema and database scripts
frontend-modern/ React/Vite application
uploads/         Locally uploaded media (not tracked by Git)
```

## Prerequisites

- JDK 17 or newer
- Maven 3.6+
- Node.js and npm
- MySQL 8+
- Google Gemini API key for AI features
- Optional: Tavily API key for web search and Tesseract OCR for image text extraction

## Configure the backend

The backend listens on port `8080` and uses the `/api` context path. Configure
the MySQL connection and credentials in
`backend/src/main/resources/application.properties` for your local environment.
The default connection expects a local MySQL server and a database named
`peer_learning`; the database is created automatically if it does not exist.

Set AI keys as environment variables before starting the backend. In PowerShell:

```powershell
$env:GOOGLE_API_KEY = "your-google-api-key"
$env:TAVILY_API_KEY = "your-tavily-api-key" # Optional
```

Set a secure local database password, admin password, and JWT secret before
using the application beyond local development. Do not commit credentials or
API keys.

## Run locally

Start the backend from the repository directory:

```powershell
cd backend
mvn spring-boot:run
```

In another terminal, install frontend dependencies and start Vite:

```powershell
cd frontend-modern
npm install
npm run dev
```

Open the local URL printed by Vite (by default `http://localhost:5173`). The
frontend sends API requests to `http://localhost:8080/api` by default. To use a
different backend URL, set `VITE_API_BASE_URL` in the frontend environment
before starting Vite.

## Build and test

Run backend tests:

```powershell
cd backend
mvn test
```

Build the frontend:

```powershell
cd frontend-modern
npm run build
```

## Database

The application uses JPA schema updates when it starts. The SQL scripts in
`database/` are also available for manual database setup or reference.

## Uploaded files

Uploaded videos and other local files are stored under `uploads/` and are
excluded from version control. Back up any files you need to keep separately.
