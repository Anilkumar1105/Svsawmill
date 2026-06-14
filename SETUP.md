# Sri Venkateswara Saw Mill — Setup & Deployment Guide

## 📁 Project Structure

```
sawmill/
├── index.html              ← Main app (all 8 pages in one SPA)
├── css/
│   └── style.css           ← Full premium UI styles
├── js/
│   ├── firebase-config.js  ← Firebase credentials (edit this)
│   ├── app.js              ← Core utilities, auth, data loading
│   ├── dashboard.js        ← Dashboard charts & analytics
│   └── modules.js          ← All 6 CRUD modules
├── firebase.json           ← Firebase hosting config
├── firestore.rules         ← Firestore security rules
├── SETUP.md                ← This file
└── README.md               ← Quick reference
```

---

## 🔥 Step 1: Create Firebase Project

1. Go to **https://console.firebase.google.com**
2. Click **"Add project"** → Name it `svsawmill`
3. Disable Google Analytics (optional) → **Create project**

---

## 🔐 Step 2: Enable Firebase Authentication

1. In Firebase Console → **Authentication** → **Get started**
2. Click **"Email/Password"** → Enable → **Save**
3. Go to **Users** tab → **Add user**:
   - **Email:** `suresh@sawmill.com`
   - **Password:** `Suresh@123`
4. Click **Add user**

---

## 🗄️ Step 3: Create Firestore Database

1. In Firebase Console → **Firestore Database** → **Create database**
2. Choose **"Start in production mode"** → **Next**
3. Select your region (e.g., `asia-south1` for India) → **Enable**
4. Go to **Rules** tab → Replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

5. Click **Publish**

---

## ⚙️ Step 4: Get Firebase Config

1. In Firebase Console → **Project Settings** (gear icon)
2. Scroll to **"Your apps"** → Click **"</>"** (Web)
3. Register app name: `SVSM Web`
4. Copy the config object. It looks like:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "svsawmill.firebaseapp.com",
  projectId: "svsawmill",
  storageBucket: "svsawmill.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

5. Open `js/firebase-config.js` in this project
6. Replace the placeholder values with your actual config

---

## 🚀 Step 5: Deploy to Firebase Hosting

### Option A: Using Firebase CLI (Recommended)

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# In your project folder
cd sawmill
firebase init hosting

# When prompted:
# - Use existing project → select svsawmill
# - Public directory → . (dot, current folder)
# - Single-page app → Yes
# - Overwrite index.html → No

# Deploy
firebase deploy
```

Your app will be live at: `https://svsawmill.web.app`

### Option B: Manual Upload

1. In Firebase Console → **Hosting** → **Get started**
2. Follow the on-screen steps
3. Or drag-and-drop files in the hosting dashboard

---

## 💻 Step 6: Run Locally (for Testing)

Simply open `index.html` in any modern browser.

Or use a local server:
```bash
# Python
python -m http.server 8000

# Node.js
npx serve .

# Then open http://localhost:8000
```

---

## 🔑 Login Credentials

| Field    | Value          |
|----------|----------------|
| Username | `Suresh`       |
| Password | `Suresh@123`   |

---

## 📊 Firebase Collections

The app auto-creates these Firestore collections when you add data:

| Collection       | Module          |
|-----------------|-----------------|
| `credit_amounts` | Credit          |
| `spending_amounts`| Spending       |
| `income_wood`   | Income Wood     |
| `outgoing_wood` | Outgoing Wood   |
| `labour_charges`| Labour Charges  |
| `van_expenses`  | Van Expenses    |

---

## ✨ Features Checklist

- ✅ Single Admin Login (Firebase Auth)
- ✅ Remember Me (localStorage)
- ✅ Show/Hide Password
- ✅ Dashboard with 7 stat cards
- ✅ Monthly profit charts (Chart.js)
- ✅ Spending breakdown pie chart
- ✅ Recent transactions table
- ✅ Credit CRUD + search + pagination + PDF
- ✅ Spending CRUD + search + pagination + PDF
- ✅ Income Wood CRUD (auto-calculates amount)
- ✅ Outgoing Wood CRUD (wood type dropdown)
- ✅ Labour Charges → auto-syncs to Spending
- ✅ Van Expenses → auto-syncs to Spending
- ✅ PDF export with 6 date filters
- ✅ Dark / Light mode toggle
- ✅ Toast notifications
- ✅ Confirmation dialogs before delete
- ✅ Mobile responsive sidebar
- ✅ Auto-calculation (Amount = Weight × Rate)
- ✅ Van total = Fuel + Bata + Loading

---

## 🛠️ Customization

### Change company name
Search and replace `Sri Venkateswara Saw Mill` in `index.html`

### Change color theme
Edit CSS variables in `css/style.css` (`:root` block):
```css
--primary: #1a5c38;      /* Main green */
--accent: #d4840a;       /* Amber accent */
```

### Add more wood types
In `index.html`, find the `owType` select and add options:
```html
<option value="New Type">New Type</option>
```

### Change default vehicle number
In `js/modules.js`, find `vanVehicle` and update the default:
```javascript
setFormVal('vanVehicle', 'YOUR VEHICLE NUMBER');
```

---

## 📱 Mobile Access

After deploying to Firebase Hosting, access from any device at your Firebase URL. The sidebar auto-collapses on mobile with a hamburger menu.

---

## 🆘 Troubleshooting

**Login fails:** Check that you created the user in Firebase Authentication with exactly `suresh@sawmill.com` and `Suresh@123`

**Data not loading:** Verify your Firebase config in `js/firebase-config.js` and check Firestore rules allow authenticated reads

**PDF not downloading:** Ensure jsPDF CDN is accessible (requires internet)

**Charts not showing:** Chart.js CDN must be accessible
