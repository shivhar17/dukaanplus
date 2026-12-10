# DukaanPlus — Digital Business Management Platform

**One Platform. Every Business. Simple Management.**

DukaanPlus is an all-in-one SaaS web application built for Indian small and local businesses, launching with full support for three core categories:
1. **Grocery Stores**
2. **Salons & Beauty Parlours**
3. **Repair Shops**

Other categories (Restaurants, Clothing Stores, Coaching Classes, Cafes, and Other Local Businesses) are displayed under **More Businesses Coming Soon** and remain disabled until future launch.

---

## Quick Start (For Presentation & Demo)

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal (usually `http://localhost:5173`).

### 1-Click Demo Logins (No Firebase setup required)
On the Home page or `/auth`, use the **1-Click Demo** buttons to inspect all three dashboards immediately:
- **Grocery Store**: *Sharma Kirana & Supermart* (`/store/sharma-kirana`)
- **Salon & Beauty Parlour**: *Glow & Grace Unisex Salon* (`/store/glow-and-grace`)
- **Repair Shop**: *QuickFix Mobile & Laptop Care* (`/store/quickfix-care`)

You can also click **Get Started / Create Account** to register a brand new business and choose a category.

---

## Optional Firebase & AI Configuration

Copy `.env.example` to `.env` and fill in your Firebase project keys if you want live Firebase Authentication, Firestore, and Storage:
- Security rules are included in `firestore.rules` and `storage.rules` so each business's private records (customers, orders, payments, suppliers) remain isolated to its owner.
- When `VITE_FIREBASE_API_KEY` is blank, DukaanPlus automatically runs in **Local Demo Mode** using browser `localStorage` so everything works reliably during demonstrations.
