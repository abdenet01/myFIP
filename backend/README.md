# CampusHub Backend

Node.js/Express/MySQL backend for the Campus Opportunity Hub frontend.

## XAMPP setup

1. Start MySQL from the XAMPP Control Panel.
2. Copy `.env.example` to `.env`.
3. Run `npm install`.
4. Run `npm run setup`.
5. Run `npm start`.
6. Open `http://localhost:3000/` or `http://localhost:3000/pages/campushub_homepage.html`.

The setup command creates the `campushub` database, tables, categories, and a development administrator. The default credentials are:

- Email: `admin@campushub.local`
- Password: `Admin123!`

Change `ADMIN_PASSWORD` and `JWT_SECRET` in `.env` before production use.

Application HTML files live in `../frontend/pages/`. The server redirects legacy
`/campushub_*.html` URLs to the corresponding page in that folder.

## Database configuration

The defaults match a standard XAMPP installation:

```text
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=campushub
```

The backend initializes the schema automatically on startup. `npm run setup` is required once to seed the admin and categories.

## API

The frontend uses same-origin `/api` routes. Authentication uses bearer tokens returned by `/api/auth/register` and `/api/auth/login`. Administrator routes require a token for a user with role `admin`.
