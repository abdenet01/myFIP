# Campus Opportunity Hub

A university-focused web platform designed to help students discover, explore, save, and apply for academic and professional opportunities.

## Frontend Overview

Campus Opportunity Hub provides a responsive web interface for students and administrators, with a focus on usability, accessibility, and consistent design.

### Features

**Student Interface**

- Student login and registration interfaces.
- Student dashboard.
- Explore opportunities with search and filtering.
- Opportunity details and application navigation.
- Saved opportunities management.
- Application questionnaire and draft handling.
- My Applications page.
- Student profile management.
- Notifications interface.

**Admin Interface**

- Admin dashboard and analytics interface.
- Submission review and approval interface.
- User management.
- Opportunity creation and management.
- Category management.

**Shared Features**

- Responsive layouts for desktop, tablet, and mobile.
- Shared navigation and reusable UI components.
- Consistent design tokens and styling.
- Theme controls.
- Loading, empty, success, and error states.
- Shared API communication layer.

## Technologies Used

- HTML5
- CSS3
- JavaScript (Vanilla JS)
- Fetch API
- REST API integration

## Project Structure

```text
campus opportunity/
├── backend/             # Node.js + Express + MySQL API
├── frontend/            # HTML, CSS, JavaScript, images
├── README.md            # Project setup and overview
└── .gitignore
```

## Running the Full Project with XAMPP

The frontend is served by the included Express backend on the same origin because its API requests use `/api`.

1. Start XAMPP MySQL.
2. In `backend/`, copy `.env.example` to `.env` and keep the default XAMPP settings (`root` with no password).
3. Run `npm install`.
4. Run `npm run setup` to create the database/schema and seed the development admin account.
5. Run `npm start`.
6. Open `http://localhost:3000/` or `http://localhost:3000/pages/campushub_homepage.html`.

The default development admin account is configured in `backend/.env.example`. Change the password before using the project outside local development.

Opening individual HTML files directly through `file://` will not provide full API functionality.
All application HTML pages are stored in `frontend/pages/`; shared CSS, JavaScript, and images remain in their existing folders.

## Current Development Status

The frontend pages, shared architecture, and API integration logic have been implemented.

The frontend has undergone:

- JavaScript syntax checks.
- HTML link and asset reference checks.
- Responsive layout testing.
- Mocked API workflow testing.

Live backend integration and database compatibility have not yet been verified.

Dashboard previews or sample data, where provided, should not be confused with real authenticated backend functionality.

## Backend

The included `backend/` application uses Node.js, Express, MySQL (`mysql2`), JWT bearer authentication, and bcrypt password hashing. It serves the frontend and provides the `/api` routes used by the existing pages.

## Author

Frontend Development — Campus Opportunity Hub
