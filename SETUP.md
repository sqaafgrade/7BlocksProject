# Farmly Production Setup Guide

## 1. Environment Variables (`.env.local` or Render Env Vars)
Copy `.env.example` to `.env.local` and fill in your credentials:

- **Firebase** (Authentication with **Google Sign-In only** + Firestore):
  - `VITE_FIREBASE_API_KEY`
  - `VITE_FIREBASE_AUTH_DOMAIN`
  - `VITE_FIREBASE_PROJECT_ID`
  - `VITE_FIREBASE_APP_ID`
- **Supabase Free Storage** (for equipment listing photos):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_SUPABASE_BUCKET=equipment-images`
- **Razorpay Test / Live Checkout**:
  - `VITE_RAZORPAY_KEY_ID` (e.g. `rzp_test_...`)
  - `VITE_RAZORPAY_ORDER_ENDPOINT` *(optional server endpoint returning `{ orderId }`)*
- **Optional Webhook Alerts** (WhatsApp/SMS/Zapier/n8n):
  - `VITE_NOTIFICATION_WEBHOOK_URL`
- `VITE_DEMO_MODE=false`

## 2. Supabase Storage Bucket Setup (Free Tier)
1. In Supabase Dashboard → **Storage** → create a **Public** bucket named `equipment-images`.
2. Add Storage RLS policies on `storage.objects` so clients can read public images and upload to `equipment-images`:
```sql
create policy "Public read equipment images"
on storage.objects for select
using (bucket_id = 'equipment-images');

create policy "Allow upload equipment images"
on storage.objects for insert
with check (bucket_id = 'equipment-images');
```

## 3. Firebase Setup
1. Enable **Google** under Firebase Console → Authentication → Sign-in method (keep other providers disabled).
2. Add your production domain under Authentication → Settings → Authorized domains.
3. Deploy security rules:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```
