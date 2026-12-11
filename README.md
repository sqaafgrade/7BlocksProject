# Farmly — Community Farm Equipment Sharing

> **A little sharing. A lot of growing.**  
> Hyperlocal peer-to-peer farm equipment sharing platform connecting farmers directly with nearby machinery owners — **0% platform commission**, transparent daily rates, conflict-free calendar locking, and support for **9 Indian languages**.

---

## Problem & Solution

### The Problem
- **Idle Capital & High Entry Cost:** Small and mid-sized farmers often cannot afford expensive tractors, harvesters, and implements needed for only a few weeks per season, while local owners leave machines idle between harvests.
- **Middlemen & Unclear Pricing:** Brokers add hidden fees and leave fuel, operator, and delivery expectations vague.
- **Double-Booking & Coordination Friction:** Phone-based bookings lead to overlapping promises, zero handover documentation, and privacy concerns over sharing personal numbers publicly.
- **Rural Accessibility:** Many agricultural apps are English-only and heavy on mobile data.

### What Farmly Solves
- **Direct Neighbour Rentals (0% Fee):** Farmers browse local Tractors, Harvesters, Seed Drills, Water Pumps, and Implements, compare up to 3 machines side by side, and request 1–14 day rentals directly.
- **Atomic Availability Locking:** Accepting a request executes inside a Firestore transaction, blocking conflicting dates in `schedules/{listingId}` so double-bookings cannot occur.
- **Privacy-First Coordination:** Owner phone numbers and pickup points remain hidden until a booking is accepted; only Google Sign-In is permitted.
- **Built for Bharat:** Supports **9 languages** (English, हिन्दी, मराठी, ਪੰਜਾਬੀ, ગુજરાતી, தமிழ், తెలుగు, ಕನ್ನಡ, বাংলা), a **Data Saver** mode for low-bandwidth regions, and responsive desktop/mobile navigation.

---

## Key Features

- **Landing Page & Spatial Discovery**
  - Hero search by equipment category, village/district, and date, plus 1-tap quick filter chips (*Under ₹1,000/day*, *With operator*, *Delivery available*).
  - **Grid & Local Radar Map** toggle plotting nearby equipment on concentric distance rings.
  - **Side-by-Side Comparison** drawer & modal for up to 3 machines.
  - Community stories, interactive FAQ accordion, Trust/Terms/Privacy modals, and first-time **Cookie & Storage Consent** banner.
- **Booking, GPS Address Capture & Payments**
  - Interactive availability calendar with quick presets (*Next 1, 2, 3, 5 days*) and instant overlap checks.
  - **Strictly User-Confirmed GPS Address Capture** via Google Maps Geocoding API (with OpenStreetMap Nominatim fallback) — displays detected village/pickup address and applies only after explicit user confirmation.
  - **Razorpay Checkout** unlocked after owner acceptance, plus option for Cash/UPI at pickup.
- **Role-Aware Dashboard (Farmer & Equipment Owner)**
  - 4 KPI summary cards, 6-month activity bar chart, request status mix, and 14-day upcoming schedule strip.
  - Searchable requests list with Accept/Decline/Cancel/Complete actions, **WhatsApp** coordination link, and printable **Handover & Inspection Sheet** with locally saved checklist.
  - Fleet manager with 1-click **Pause / Publish** toggle and per-machine revenue/booking metrics.
  - **Verified Farmer Reviews** (1–5 stars, limited to one review per completed booking).
- **Realtime Notifications & Email Alerts**
  - User-scoped Firestore `/notifications` streamed in realtime to the header notification bell (`recipientId === uid`).
  - Server-side **Brevo** transactional emails (`/api/send-email`) for new orders, accepted orders, and rejected orders.
- **Media Storage**
  - Browser-side image compression uploaded to **Supabase Storage** (`equipment-images` public bucket).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 7, Lucide Icons
- **Authentication & Database:** Firebase Authentication (Google Sign-In only) & Cloud Firestore (`firestore.rules`)
- **Storage:** Supabase Storage (Free Tier public bucket REST upload)
- **Payments:** Razorpay Checkout (`checkout.razorpay.com`)
- **Backend / API Middleware:** Node.js HTTP server (`server/index.mjs`, `server/api.mjs`) & Vite dev middleware for Brevo email dispatch and optional Razorpay order creation
- **Testing:** Vitest (unit & Firestore rules tests) and Playwright (desktop & mobile E2E)

---

## Project Structure

```text
├── public/                 # Static assets, manifest, and equipment images
├── server/
│   ├── api.mjs             # Brevo transactional email & Razorpay order helpers
│   └── index.mjs           # Production Node server (static dist + /api/*)
├── src/
│   ├── components/
│   │   ├── Auth.tsx                # Google-only authentication modal
│   │   ├── Dashboard.tsx           # Role-aware dashboard, Razorpay, reviews, handover
│   │   ├── EquipmentDetails.tsx    # Booking form, calendar, reviews, address capture
│   │   ├── LandingSections.tsx     # LocalRadarMap, CompareModal, CommunityStories, FAQ
│   │   ├── ListingEditor.tsx       # Equipment form with Supabase photo upload
│   │   └── Shared.tsx              # Cards, LanguageMenu, AddressCaptureControl, CookieConsent
│   ├── lib/
│   │   ├── Store.tsx               # Firebase listeners, transactions, notifications
│   │   ├── domain.ts               # Validation, date math, dashboard metrics
│   │   ├── email.ts                # Order email payload builder (/api/send-email)
│   │   ├── firebase.ts             # Firebase app, Auth, Firestore setup
│   │   ├── geocode.ts              # Google Maps / Nominatim reverse geocoding
│   │   ├── i18n.tsx                # 9-language translations provider
│   │   ├── razorpay.ts             # Razorpay checkout loader
│   │   ├── starterCatalog.ts       # Owner starter equipment catalog templates
│   │   └── supabase.ts             # Image compression & Supabase Storage upload
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   └── upgrade.css
├── tests/
│   ├── domain.test.ts      # Vitest unit tests
│   ├── rules.test.ts       # Firestore security rules test suite
│   └── e2e/farmly.spec.ts  # Playwright desktop & mobile E2E tests
├── firestore.rules         # Strict Firestore validation & access control rules
├── firestore.indexes.json
├── render.yaml             # Render Node deployment blueprint
├── SETUP.md                # External service setup instructions
└── .env.example            # Environment variable template
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Firebase, Supabase, Razorpay, Google Maps, and Brevo keys. See [SETUP.md](./SETUP.md) for Supabase Storage policies and Firebase Console configuration.

> **Security Note:** Never prefix secret keys (`BREVO_API_KEY`, `RAZORPAY_KEY_SECRET`) with `VITE_`. Only server middleware reads them so secrets are never exposed in client bundles.

### 3. Run Locally
```bash
npm run dev
```

### 4. Production Build & Start
```bash
npm run build
npm start
```

---

## Testing

```bash
# Run unit tests
npm test

# Run Playwright E2E tests (Desktop Chrome & Mobile iPhone 13)
npm run test:e2e

# Run Firestore security rules tests (requires Firebase emulator + Java)
npm run test:rules
```

---

## Security Highlights

- **Strict Google Auth:** Enforces `sign_in_provider == 'google.com'` in `firestore.rules`.
- **Tamper-Proof Bookings & Schedules:** Consecutive 1–14 day validation, server-side price consistency checks, and atomic schedule day locking/release.
- **Scoped Notifications:** Only the intended `recipientId` can read, mark read, or delete notification documents.
- **Single Verified Review:** Reviews live at `/reviews/{bookingId}` and require `booking.status == 'completed'` and `booking.farmerId == request.auth.uid`.
