# SocialVault

SocialVault is a private, real-time collaborative photo-sharing application built with Angular and Node.js.

## Prerequisites

- Node.js 20+
- MongoDB
- Clerk application
- ImageKit account

## Setup

1. Copy `backend/.env.example` to `backend/.env` and provide real values.
2. Copy `frontend/.env.example` to `frontend/.env` if your deployment pipeline uses it.
3. Install and start each application:

```bash
cd backend && npm install && npm run dev
cd ../frontend && npm install && npm start
```

The Angular development server runs on `http://localhost:4200` and proxies `/api` to the backend. The backend default port is `3000`.

To open the frontend from a phone on the same Wi-Fi network:

1. Run `npm start` in `frontend` (it binds to `0.0.0.0`).
2. Find this computer's LAN IPv4 address (for example `ipconfig` on Windows).
3. Open `http://<LAN-IP>:4200` on the phone.
4. Ensure Windows Firewall permits Node/Angular on the private network and that the devices are on the same Wi-Fi/VLAN.

The phone must be able to reach the backend separately as well. The development proxy targets `http://localhost:4000` from the Angular server, while browser Socket.IO currently uses port `4000` on the frontend hostname.

## Important configuration

- Clerk publishable and secret keys must come from Clerk.
- Frontend code must contain no secret keys.
- ImageKit private keys belong only in backend environment configuration.
- `MONGODB_URI` is required by the backend.

## Builds

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

This repository includes backend foundations for authentication, users, groups, invitations, photos, MongoDB models, ImageKit uploads, and Socket.IO. External services require valid environment configuration and are not available until credentials are supplied.
