# CivicFix — Frontend Web Application

The modern, responsive web application for the **CivicFix** civic complaint management system. Built with React 18, Vite, TypeScript, Tailwind CSS, Lucide icons, and Leaflet interactive maps.

---

## 📁 Directory Structure

```
frontend/
├── public/                # Static assets (favicons, icons)
├── src/
│   ├── assets/            # App images, logos, illustrations
│   ├── components/        # Reusable UI components
│   │   ├── admin/         # Department management, SLA, staff oversight
│   │   ├── citizen/       # Complaint submission forms, tracking cards
│   │   ├── common/        # Buttons, Modals, Badges, Search bars
│   │   ├── layout/        # Navbar, Sidebar, Footer, Breadcrumbs
│   │   ├── map/           # Interactive Leaflet map & geo-pins
│   │   └── staff/         # Resolution workflows, internal notes
│   ├── context/           # React Context providers (AuthContext, ThemeContext)
│   ├── layouts/           # Page layout wrappers (Citizen, Staff, Admin, Public)
│   ├── lib/               # Utilities, Supabase client initialization, constants
│   ├── pages/             # Route pages (Citizen, Staff, Admin, Public landing)
│   ├── routes/            # Route configurations and ProtectedRoute wrappers
│   ├── services/          # API & data services (issues, storage, mockData fallback)
│   ├── types/             # TypeScript interfaces and domain models
│   ├── App.tsx            # Root component with routing
│   ├── main.tsx           # Application entry point
│   └── index.css          # Tailwind CSS styles and custom utilities
├── index.html             # HTML entry point with metadata & SEO tags
├── package.json           # Dependencies and scripts
├── tailwind.config.js     # Tailwind CSS theme configuration
├── tsconfig.json          # TypeScript compiler configuration
└── vite.config.ts         # Vite bundler configuration
```

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Set your Supabase credentials:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```
*(If credentials are not provided, CivicFix automatically falls back to an interactive demo mode with persistent local state).*

### 3. Start the Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
```

---

## 🎨 Design System & Roles

CivicFix supports three key user roles:
1. **Citizen**: Report complaints with geo-tagging and photographic evidence, track tickets, receive real-time notifications, and provide feedback on resolved issues.
2. **Staff / Department Officer**: View assigned complaints, add internal notes, escalate issues, update resolution progress, and upload resolution proof.
3. **Administrator**: Oversee city-wide civic metrics, reassign tickets across departments, manage staff workload, and configure SLA policies.
