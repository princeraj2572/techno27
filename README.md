# Techno-aiMBiAtion 2027

The website and registration system for O.P. Jindal University's annual fest, 16 to 18 February 2027.

**Live site:** <https://technoaimbiation.opju.ac.in>

## Features

- Email OTP sign-up, with free entry for OPJU emails and paid entry for other participants
- Team registration, with invitations that members accept or decline
- Payment entry by participants and approval by admins
- Accommodation requests and a help desk
- A QR code for each participant, scanned at check-in
- Separate dashboards for developers, admins, event managers and participants
- Excel exports, audit log and page analytics

## Built with

Next.js 15, React 19, TypeScript, MongoDB with Mongoose, Tailwind CSS 4, JWT sessions (jose), Nodemailer and ZXing for QR scanning.

## Run it locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` before you start the server. It needs a MongoDB connection string and database name, a JWT secret and the SMTP account that sends the sign-up codes.

## Project layout

| Path | What it holds |
| --- | --- |
| `src/app/(functionality)` | Sign-up, login and the dashboards for each role |
| `src/app/events` | Event pages |
| `src/app/api` | Exports, uploads, sessions and other API routes |
| `src/features` | Business logic, one folder per area |
| `load-test` | k6 load-test scripts |
| `deploy` | Deploy script, Nginx and PM2 settings |

Deployment steps are in [DEPLOYMENT_AWS.md](DEPLOYMENT_AWS.md).
