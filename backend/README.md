# Backend

Express + MongoDB API for the mobile donation platform.

## Main Areas

- auth
- users
- hospitals
- hospitalRequests
- bloodAppointments
- itemDonations
- fundDonations
- notifications
- inventory
- role-based mobile route modules for donor, hospital, managers, and admin

## Run

```powershell
cd "C:\Users\LOQ\Documents\Mobile app\backend"
npm install
npm run dev
```

## Environment

Copy `.env.example` to `.env` and set:

- `MONGO_URI`
- `JWT_SECRET`
- `PORT`
- `CLIENT_URL`

`CLIENT_URL=*` is acceptable for local mobile-first development because the Expo app reaches this API directly.

## Seeded Accounts

The backend seeds working demo accounts on startup:

- `admin@gmail.com / Admin@12345`
- `hospital@gmail.com / Hospital@12345`
- `itemmanager@gmail.com / Item@12345`
- `bloodmanager@gmail.com / Blood@12345`
- `fundmanager@gmail.com / Fund@12345`
- `donor@gmail.com / Donor@12345`
