# Mess Management System 🍽️

A role-based web app to digitize and streamline hostel mess operations — from **attendance tracking** to **billing** and **payment receipts**.

---

## ✨ Features

### Admin Panel
- 📊 Dashboard with stats & charts
- 👨‍🎓 Student management
- ✅ Daily attendance tracking (with attendance automation support)
- 📋 Attendance request approval flow
- 🏖️ Leave request management
- 🧾 Billing generation (with auto-billing)
- 💳 Payment tracking + receipts management
- 🍱 Mess menu/items management
- 📢 Notice board for announcements

### Student Portal
- 🏠 Attendance summary
- 📅 View attendance history
- 💰 View bills and payment history
- 🧾 Download payment receipts (PDF)
- 📝 Submit leave requests
- 👤 Manage profile

---

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Vite
- **UI:** Tailwind CSS + shadcn/ui (Radix UI primitives)
- **Backend / DB:** Firebase Firestore
- **Auth:** Firebase Authentication
- **Charts:** Recharts
- **PDF:** jsPDF
- **Routing:** React Router DOM v6
- **Data fetching:** TanStack React Query

---

## ⚙️ Prerequisites

- Node.js `>= 18.x`
- npm (or bun)
- A Firebase project

---

## 🚀 Local Setup

### 1) Clone
```bash
git clone <YOUR_GIT_URL>
cd "Mess Management"
```

### 2) Install dependencies
```bash
npm install
# or
bun install
```

### 3) Firebase configuration
Create a `.env` file in the project root and add your Firebase values:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4) Run development server
```bash
npm run dev
```

App: `http://localhost:5173`

### 5) Build
```bash
npm run build
```

---

## 📌 Usage

- **Admin:** `/admin-login`
- **Student:** `/student-login`

---

## 🧱 Project Structure (high level)

```text
src/
  components/      # Shared components
  hooks/           # Custom hooks (auth, billing, attendance, etc.)
  lib/             # Firebase utilities & helpers
  pages/
    admin/         # Admin pages
    student/       # Student pages
functions/        # Firebase Cloud Functions (if used)
public/           # Static assets
```

---

## 🧾 Deployment

This project can be deployed to platforms like **Firebase Hosting** / Netlify (depending on your configuration).

---

## 🤝 Contributing

1. Fork the repo
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit: `git commit -m "feat: add your feature"`
4. Push: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

MIT License

