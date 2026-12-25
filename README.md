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
CampusHub/
├── css/
│   └── styles.css
├── js/
│   ├── api.js
│   ├── events.js
│   └── pages/
├── images/
├── *.html
└── README.md
```

## Running the Frontend

The frontend is designed to be served through an Express backend on the same origin because its API requests use `/api`.

1. Obtain the configured backend server from the development team.
2. Start the backend server.
3. Open the frontend through the backend server URL.
4. Sign in using an appropriate account.

Opening individual HTML files directly through `file://` will not provide full API functionality.

## Current Development Status

The frontend pages, shared architecture, and API integration logic have been implemented.

The frontend has undergone:

- JavaScript syntax checks.
- HTML link and asset reference checks.
- Responsive layout testing.
- Mocked API workflow testing.

Live backend integration and database compatibility have not yet been verified.

Dashboard previews or sample data, where provided, should not be confused with real authenticated backend functionality.

## Project Scope

This repository focuses on the **frontend implementation** of Campus Opportunity Hub.

It documents the interface, client-side behavior, styling, and frontend API integration layer. Backend implementation and live database operations are outside the scope of this repository.

## Author

Frontend Development — Campus Opportunity Hub
