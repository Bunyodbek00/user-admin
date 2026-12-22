# User Admin

A web app with registration, login and a user management table. Every signed-in user can block, unblock and delete any user, including themselves.

**Stack:** Node.js, Express, EJS, Sequelize (ORM), PostgreSQL, Bootstrap 5, Bootstrap Icons.

## Unique e-mail index

E-mail uniqueness is guaranteed by the database, not by the application code. The `users` table has a unique index:

```sql
CREATE UNIQUE INDEX users_email_unique_idx ON public.users USING btree (email)
```

It is declared in `src/db.js` (the `indexes` option of the `User` model) and created by `sequelize.sync()` on start. E-mails are stored in lower case, so `Alice@x.com` and `alice@x.com` count as the same address.

The application never checks whether an e-mail exists before inserting. When the database rejects a duplicate, `src/routes/auth.js` catches `UniqueConstraintError` and shows "A user with this e-mail is already registered."

To list the indexes:

```
npm run show-indexes
```

or in any PostgreSQL client:

```sql
SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users';
```

## How it works

- **Registration:** the user is created immediately and sent to the login page with a message. The confirmation e-mail is sent in the background to the address the user registered with. It usually arrives within a minute; if it isn't in the inbox, check the **Spam** folder.
- **Confirmation:** the link in the e-mail changes the status from `unverified` to `active`. A blocked user stays blocked.
- **Login:** any non-empty password works. Unverified users can sign in; blocked users cannot.
- **Every request** except login, registration and the confirmation link loads the current user from the database (`src/middleware/auth.js`). If the user was blocked or deleted, the session ends and the browser is sent to the login page.
- **Table:** sorted by last login, newest first. Checkboxes select rows; the header checkbox selects or deselects all.
- **Toolbar:** Block (button with text), Unblock (icon), Delete (icon), Delete unverified (icon, deletes all unverified users). The first three are disabled until at least one user is selected.
- **Deleting** removes the row from the database, so a deleted user can register again with the same e-mail.

## Run locally

```
npm install
cp .env.example .env      # then set DATABASE_URL to your PostgreSQL database
npm start
```

Open http://localhost:3000. With `BREVO_API_KEY` and `MAIL_FROM` set, confirmation e-mails are sent to the registered address (check **Spam** too). Without them, the e-mail is printed to the console instead.

Locally the confirmation link points to `http://localhost:3000`, so open it on the same computer while the app is running.

## Environment variables

| Name | Meaning |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Any long random string |
| `APP_URL` | Public address of the app, used in confirmation links |
| `NODE_ENV` | `production` on the server (secure cookies) |
| `BREVO_API_KEY`, `MAIL_FROM` | Brevo HTTP API key and a verified sender address |