# login.spec.ts

Each test starts logged out and logs in with the email and password form.

- A researcher lands on the **Projects and Plans Dashboard** (`/projects`) and sees the account menu in the header.
- An org admin lands on the organization's Projects page (`/admin/projects`). Super admins land on `/admin`, but the tests can't log in as one.
- Logging in sets the access and refresh token cookies, and both are http-only.
- A logged-out visitor to the homepage sees the **Login** button instead of the account menu.
