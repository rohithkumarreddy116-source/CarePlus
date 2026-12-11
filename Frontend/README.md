# CarePlus React frontend

The frontend is a Vite powered React single page application. It includes the public landing page and booking form, patient registration and login, patient dashboard, and admin dashboard.

## Run locally

Start the backend from the `backend` directory with `node server.js`, then start the React app from this directory:

```sh
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). Patient authentication and registration use the existing backend at `http://localhost:5000/api/patients`. Appointment bookings and editable profile details continue to use browser storage, matching the current application behavior.

## Demo staff sign-ins

Doctors and receptionists create their own accounts from the registration page. Staff account details are stored in MySQL with bcrypt password hashes. New doctors enter a specialty and appear in the booking directory. Receptionists can view all appointments, so only people who should have that access should create a receptionist account.

Admins can also add a doctor from **Admin dashboard → Manage doctors → Add doctor**. The admin enters the doctor's initial password and shares it with them; the doctor can then sign in with that email and password.

## Production build

Run `npm run build`. The generated app is written to `dist/`. Configure the static host to serve `index.html` for app routes such as `/login`, `/register`, `/patient`, and `/admin`.
