# 🎫 EventFlow — Full-Stack Event Management Platform

A complete production-ready event management system with QR code invitations, bulk guest import, automated email sending, and a real-time check-in portal with camera QR scanning.

---

## ✨ Features

### Admin Panel
- **Multi-event management** — create and manage multiple events
- **Guest management** — add, edit, delete guests with search & filters
- **Bulk Excel import** — upload `.xlsx` files with hundreds of guests at once
- **Personalized invitations** — send emails with auto-filled templates and embedded QR codes
- **Email template editor** — customize subject and body with placeholders
- **Dashboard** — live stats, check-in progress, charts by staff

### Check-in Portal
- **Camera QR scanning** — uses device camera to scan guest QR codes in real-time
- **Manual ID entry** — fallback keyboard entry for the guest ID
- **Companion tracking** — record how many additional persons entered with each guest
- **Undo check-in** — reverse accidental check-ins instantly
- **Live log** — real-time feed of recent check-ins with timestamps and staff names

### Staff & Security
- **Role-based access** — Admin / Employee / Security roles
- **PIN login** — fast pin-pad login for security staff at the door
- **Email + password login** — for admins and employees
- **Staff management** — create, deactivate, assign to events

### Data & Reporting
- **Excel export** — full guest + check-in log report
- **QR code download** — per-guest PNG QR codes
- **Invitation status tracking** — see who was sent an invite and when

---

## 🏗 Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js, Express.js |
| **Database** | SQLite (via better-sqlite3) |
| **Auth** | JWT + bcryptjs |
| **Email** | Nodemailer (SMTP) |
| **QR Generation** | qrcode library |
| **Excel I/O** | xlsx (SheetJS) |
| **Frontend** | React 18, Vite |
| **Routing** | React Router v6 |
| **Charts** | Recharts |
| **QR Display** | qrcode.react |
| **Notifications** | react-hot-toast |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 9+
- An SMTP email account (Gmail, SendGrid, etc.)

### 1. Clone & Install

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
JWT_SECRET=your-very-secret-key-change-this    # CHANGE THIS!
DB_PATH=./data/eventflow.db

# Gmail example:
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-app-password              # Use Gmail App Password, not your regular password
EMAIL_FROM=EventFlow <your-gmail@gmail.com>

FRONTEND_URL=http://localhost:3000
```

> **Gmail setup**: Go to Google Account → Security → 2-Step Verification → App Passwords. Generate an app password for "Mail".

### 3. Run in Development

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Health: http://localhost:5000/api/health

### 4. Default Login

| Role | Email | Password |
|---|---|---|
| Admin | admin@eventflow.com | admin123 |
| Security | security@eventflow.com | security123 (PIN: 5678) |

> **Change these immediately after first login!**

---

## 📁 Project Structure

```
eventflow/
├── backend/
│   ├── models/
│   │   └── database.js          # SQLite schema + seeding
│   ├── middleware/
│   │   └── auth.js              # JWT authentication
│   ├── routes/
│   │   ├── auth.js              # Login, staff CRUD
│   │   ├── events.js            # Event CRUD + export
│   │   ├── guests.js            # Guest CRUD, import, email
│   │   └── checkin.js           # QR check-in, log, stats
│   ├── utils/
│   │   └── email.js             # Nodemailer + QR attachment
│   ├── server.js                # Express entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── AdminLayout.jsx  # Sidebar + navigation
    │   │   └── UI.jsx           # Shared components (Btn, Card, Modal...)
    │   ├── hooks/
    │   │   └── useAuth.jsx      # Auth context + JWT storage
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── PinLoginPage.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── EventsPage.jsx
    │   │   ├── GuestsPage.jsx
    │   │   ├── EventSettingsPage.jsx
    │   │   ├── StaffPage.jsx
    │   │   └── CheckInPage.jsx
    │   ├── utils/
    │   │   └── api.js           # Axios client + all API calls
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 📧 Email Template Placeholders

| Placeholder | Replaced with |
|---|---|
| `{{name}}` | Guest's full name |
| `{{id}}` | Guest's unique ID |
| `{{email}}` | Guest's email |
| `{{table}}` | Assigned table number |
| `{{eventName}}` | Event name |
| `{{date}}` | Event date |
| `{{time}}` | Event time |
| `{{venue}}` | Event venue |

---

## 📊 Excel Import Format

The import file must have these column headers (case-insensitive):

| Column | Required | Description |
|---|---|---|
| Name | ✅ | Guest full name |
| Email | ✅ | Guest email address |
| Phone | ❌ | Phone number |
| Table | ❌ | Table assignment |
| Notes | ❌ | VIP, dietary needs, etc. |

Download the template from the Guests page → Import Excel → Download Template.

---

## 🔒 Security Notes

- Change `JWT_SECRET` to a long random string in production
- Change default admin password immediately
- Use HTTPS in production (set `SMTP_SECURE=true` if using port 465)
- SQLite is fine for events up to ~10,000 guests; migrate to PostgreSQL for larger scale
- Rate limiting is applied to login endpoints (50 req/15min)

---

## 🚢 Production Deployment

### Option A: Single Server (Express serves React build)

```bash
# Build frontend
cd frontend && npm run build

# Set NODE_ENV
export NODE_ENV=production

# Start backend (serves frontend too)
cd backend && node server.js
```

### Option B: Separate deployments

- **Backend**: Deploy to Railway, Render, Fly.io, or any VPS
- **Frontend**: Deploy to Vercel, Netlify, or Cloudflare Pages
- Update `FRONTEND_URL` in backend `.env` and `VITE_API_URL` in frontend

### Docker (optional)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY backend/package*.json backend/
RUN cd backend && npm install --production
COPY backend/ backend/
COPY frontend/dist/ frontend/dist/
ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "backend/server.js"]
```

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Email + password login |
| POST | `/api/auth/pin-login` | Name + PIN login (security) |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/auth/staff` | List all staff (admin) |
| POST | `/api/auth/staff` | Create staff (admin) |

### Events
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/events` | List events with stats |
| POST | `/api/events` | Create event |
| PUT | `/api/events/:id` | Update event |
| DELETE | `/api/events/:id` | Delete event + guests |
| GET | `/api/events/:id/export` | Download Excel report |

### Guests
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/guests?event_id=&search=&status=` | List guests |
| POST | `/api/guests` | Add guest |
| POST | `/api/guests/import` | Bulk import Excel |
| GET | `/api/guests/template/download` | Download import template |
| GET | `/api/guests/:id/qr` | Get QR code image |
| POST | `/api/guests/:id/send-invitation` | Send invitation email |
| POST | `/api/guests/send-all-invitations` | Send to all guests |

### Check-in
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/checkin` | Check in a guest |
| POST | `/api/checkin/undo` | Undo check-in |
| GET | `/api/checkin/lookup/:id` | Look up guest |
| GET | `/api/checkin/stats/:event_id` | Live stats |
| GET | `/api/checkin/log?event_id=` | Check-in log |

---

## 📱 Mobile Usage (Security Staff)

1. Open the site on your phone or tablet
2. Go to `/pin` for PIN login
3. Enter name + PIN on the numpad
4. Use the **Scan QR** mode — tap "Activate Camera"
5. Point camera at guest's QR code → result appears instantly
6. Adjust companions count → tap **Confirm Check-in**

---

*Built with ❤️ using EventFlow Platform*
