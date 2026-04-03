# 💸 Why Am I Broke? — Personal Finance Tracker

A full-stack personal finance tracker that helps you understand exactly where your money goes. Track income, expenses, budgets, and visualize your financial habits with interactive charts.

---

## 🚀 Live Demo

👉 https://why-am-i-broke-fm09pkvz7-gaurisalaskars-projects.vercel.app/


## ✨ Key Highlights

* 🔐 Secure authentication using Supabase Auth
* 📊 Interactive financial reports with charts (Recharts)
* 💳 Full transaction management (add, edit, delete, filter, export)
* 📱 Fully responsive design (mobile + desktop)
* 🌙 Dark mode with saved preferences
* ☁️ Deployed on Vercel

---

## 🛠 Tech Stack

* **Frontend:** React + Vite + Tailwind CSS
* **Backend/Database:** Supabase (PostgreSQL + Auth)
* **Charts:** Recharts
* **Icons:** Lucide React
* **Hosting:** Vercel

---

## ⚙️ Features

* 🔐 Authentication (Sign up / Login)
* 🏠 Dashboard (balance, income, expenses, budget)
* 💳 Transactions (search, filter, edit, delete, export CSV)
* 📊 Reports (bar + donut charts)
* ⚙️ Settings (profile, currency, budget)
* 🌙 Dark mode
* 📱 Responsive UI

---

## ⚡ Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/why-am-i-broke.git
cd why-am-i-broke
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment Variables

Create a `.env` file:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run the App

```bash
npm run dev
```

---

## 🗄 Database Setup

For database schema and setup instructions, refer to:
👉 `docs/database-setup.md`

---

## 🧠 What I Learned

* Building full-stack apps using React and Supabase
* Implementing secure access with Row Level Security (RLS)
* Handling real-world CRUD operations
* Managing authentication and state
* Deploying production-ready applications

---

## 🔮 Future Improvements

* 💳 Payment gateway integration (Cashfree / Stripe)
* 🤖 AI-based spending insights
* 🔁 Recurring transaction tracking
* 👨‍👩‍👧 Shared budgets (multi-user support)
* 📱 Mobile app version

---

## 🌟 Acknowledgements

Built as part of a learning journey in full-stack web development using modern tools and best practices.

---


## Project Structure

```
why-am-i-broke/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Transactions.jsx
│   │   ├── Reports.jsx
│   │   ├── Settings.jsx
│   │   └── ProtectedRoute.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   └── Register.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── lib/
│   │   └── supabase.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env                  ← create this yourself (never commit!)
├── .env.example
├── .gitignore
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── vercel.json
└── package.json
```

---

## 📬 Contact

Feel free to connect or give feedback on this project!

Good luck! May your balance never go negative 🤞

