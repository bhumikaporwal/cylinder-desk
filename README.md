# Cylinder Desk
Next.js + Neon Postgres. Deploy on Vercel.

## Deploy
1. Push this folder to GitHub and import it in Vercel.
2. Vercel project > Storage > add **Neon** (sets `DATABASE_URL`).
3. Project > Settings > Environment Variables, add:
   - `AUTH_SECRET`: any long random string
   - `ADMIN_USERNAME`: e.g. `owner`
   - `ADMIN_PASSWORD`: your first admin password
4. Deploy (redeploy if you added variables afterwards).

## First user
Open the site's login page once. Tables are created and, because there are no users yet,
the first admin is created from `ADMIN_USERNAME` / `ADMIN_PASSWORD`. Log in with those.
(If you skip the variables, the login is `admin` / `admin123`. Change it straight away in Admin.)
The variables are only used when the users table is empty, so changing them later does nothing.

## Then
1. Admin > Users: add loaders and a second admin; set passwords.
2. Admin > Pricing: defaults are Rs 560 gas charge, first 30 days Rs 1/day, then Rs 3/day.
3. Cylinders: add serial numbers (admin only). New ones start as Filled.
4. Customers: add customers. Issue and return from the Issue page or Dashboard.

## Activity log
Admin > View activity log shows logins (and failed logins), issues, returns, refills,
new customers/cylinders/users, password resets and pricing changes, with who and when.
Filter by user.

Local: `npm i`, put the same vars in `.env.local`, `npm run dev`.
