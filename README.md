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

## Mobile App (Expo)

The mobile app under `mobile/` uses two environment files selected automatically by `NODE_ENV`:

- `mobile/.env.development` — local backend (`http://localhost:4000`). On a physical phone in dev mode, `localhost` is automatically swapped for your Expo host's LAN IP. For an Android emulator, use `http://10.0.2.2:4000`.
- `mobile/.env.production` — deployed backend (`https://socialvault-x9hv.onrender.com`, also the default fallback when unset).

Machine-specific overrides can go in `mobile/.env.development.local` or `mobile/.env.production.local` (gitignored). `mobile/eas.json` leaves `EXPO_PUBLIC_API_URL` unset so EAS build profiles respect these env files.

Run from `mobile/` after `npm install`:

| Command | Mode | Env file |
| --- | --- | --- |
| `npm run start:dev` (`android:dev`, `ios:dev`, `web:dev`) | Development | `.env.development` |
| `npm run start:prod` (`android:prod`, `ios:prod`, `web:prod`) | Production (`--no-dev --minify`) | `.env.production` |
| `npm run export:dev` | Development export (`--dev`) | `.env.development` |
| `npm run export:prod` | Production export | `.env.production` |

Each script prints a startup banner in the terminal showing the active mode, env files found, resolved backend URL, and the exact source supplying `EXPO_PUBLIC_API_URL`. In development mode, the app also logs runtime config, outgoing/incoming API calls with status and duration, and auth lifecycle events (with tokens omitted and Clerk publishable keys masked). Verbose runtime API logs are disabled in production builds.

This repository includes backend foundations for authentication, users, groups, invitations, photos, MongoDB models, ImageKit uploads, and Socket.IO. External services require valid environment configuration and are not available until credentials are supplied.

## Backend API

The backend Express routes are mounted at `/auth`, `/group`, and `/upload`. The frontend development proxy exposes them under `/api` and rewrites `/api` away, for example `/api/group/getgroups/me` reaches `/group/getgroups/me`.

Unless noted otherwise, routes use Clerk authentication. Send the Clerk session according to your configured Clerk/Express integration; unauthenticated requests return `401`:

```json
{ "success": false, "message": "Unauthorized" }
```

The `requireAuth` middleware also returns `500` if Clerk user lookup fails.

### Authentication and users

| Method | Route | Auth | Purpose | Request / result |
| --- | --- | --- | --- | --- |
| `GET` | `/api/auth/config` | No | Return the Clerk publishable key. | Response: `{ "publishableKey": "..." }`; `500` if not configured. |
| `GET` | `/api/auth/login` | Yes | Create or update the local SocialVault user and update `lastLogin`. | Response includes `message: "You are authenticated!"` and `authenticated: true`. |
| `GET` | `/api/auth/usersearch?email=<text>` | Yes | Find registered emails beginning with the search text. | Query: `email` (required). Response: `{ "success": true, "emails": ["..."] }`. |
| `GET` | `/api/auth/profile` | Yes | Return the authenticated user's profile. | Response: `{ "success": true, "data": { clerkId, fullName, imageUrl, primaryEmailAddress, createdAt, lastLogin } }`. |
| `POST` | `/api/auth/logout` | Yes | Mark the local user offline and update `lastSeen`. | Response: `{ "success": true, "message": "Logged out successfully" }`. |

Example user-search request:

```text
GET /api/auth/usersearch?email=ron
```

### Groups

| Method | Route | Auth | Purpose | Request / result |
| --- | --- | --- | --- | --- |
| `POST` | `/api/group/creategroup` | Yes | Create a group. | JSON body: `{ "name", "description", "isMain" }`; `description` may be optional in the controller even though it currently validates it. `201`: `{ "success": true, "message": "Group created successfully", "group": ... }`. |
| `DELETE` | `/api/group/deletegroup/:groupId` | Yes | Delete a group; creator only. | `groupId` must be a valid MongoDB ObjectId. Response: `{ "success": true, "message": "Group deleted successfully" }`. |
| `GET` | `/api/group/getgroups/:email` | Yes | List groups visible to an email. | Use `me` for the authenticated email. Optional query: `type=all|created|shared`, `page`, `limit`. Default page size is 10. |
| `GET` | `/api/group/:groupId` | Yes | Return group detail and membership metadata. | Returns `data`, `isAdmin`, `isCreator`, `admins`, and `invitations` when permitted. |
| `PUT` | `/api/group/manageGroupAccess/:groupId/:email/:action` | Yes | Invite/remove a member or change admin status. | `action`: `add`, `remove`, `makeadmin`, or `removeadmin`. The email is URL-encoded. |
| `GET` | `/api/group/userNotifications` | Yes | List invitations for the authenticated user. | Response includes `data` and `unreadCount`. |
| `POST` | `/api/group/respondToInvite/:groupId/:action` | Yes | Accept or reject a pending invitation. | `action`: `accept` or `reject`. |
| `PUT` | `/api/group/main/:groupId` | Yes | Set a user's main group. | Response includes `mainGroupId`. |

Group-list example:

```text
GET /api/group/getgroups/me?type=all&page=1&limit=20
```

The list response has this general shape:

```json
{
  "success": true,
  "type": "all",
  "data": [],
  "meta": { "total": 0, "page": 1, "limit": 20, "pages": 0 }
}
```

Group list items include group fields plus `isMain`, `isAdmin`, `isCreator`, and `invitations` (where the authenticated user is an admin).

Access-management behavior:

- `add` creates a pending invitation for a registered user.
- `remove` removes access and may also remove the invitation.
- `makeadmin` requires the target to already have access.
- `removeadmin` changes admin status.
- Only the creator can change administrators.
- The creator cannot be removed.

### Images

All image routes require Clerk authentication and group/image access is checked by the controller.

| Method | Route | Auth | Purpose | Request / result |
| --- | --- | --- | --- | --- |
| `POST` | `/api/upload/uploadImage` | Yes | Upload one image to a group. | `multipart/form-data`: `image` (one image, maximum 20 MB) and `groupId`. `201`: `{ "success": true, "data": image }`. |
| `GET` | `/api/upload/group/:groupId?page=<page>&limit=<limit>` | Yes | Return a paginated group image list. | `page` defaults to 1 and `limit` defaults to 1. Response: `{ "success": true, "data": [], "meta": { "page", "limit", "total", "pages" } }`. |
| `GET` | `/api/upload/download-all/:groupId` | Yes | Download all accessible group images as a ZIP. | Binary `application/zip` response. |
| `POST` | `/api/upload/download-selected` | Yes | Download selected accessible images as a ZIP. | JSON body: `{ "ids": ["imageId", "..."] }`. |
| `GET` | `/api/upload/download/:imageId` | Yes | Download an original image. | Streams the stored image with a download `Content-Disposition` header. |
| `DELETE` | `/api/upload/selected` | Yes | Delete selected images. | JSON body: `{ "ids": ["imageId", "..."] }`; creator/admin authorization. |
| `DELETE` | `/api/upload/:imageId` | Yes | Delete one image. | Creator/admin authorization; returns `{ "success": true }`. |

Upload example:

```text
POST /api/upload/uploadImage
Content-Type: multipart/form-data

image=<file>
groupId=<group ObjectId>
```

Stored image objects include `groupId`, `fileId`, `name`, `originalUrl`, `thumbnailUrl`, `uploadedBy`, `createdAt`, and `updatedAt`.

### Common errors

Controllers commonly return JSON of these forms:

```json
{ "success": false, "message": "Error description" }
```

or:

```json
{ "success": false, "error": "Error description" }
```

Typical status codes are `400` for invalid input, `401` for missing authentication, `403` for insufficient permissions, `404` for missing/inaccessible resources, `409`-style application validation is generally returned as `400`, and `500` for server/provider failures.

### Socket.IO

The backend also attaches Socket.IO to the HTTP server. Connect with an authenticated Clerk token:

```js
io({ auth: { token } });
```

Client events:

- `join_group(groupId)` — join a group room.
- `leave_group(groupId)` — leave a group room.

Server-to-user events emitted by the backend include `group_invite`, `group_removed`, and `group_invite_status`.
