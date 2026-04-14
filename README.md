# ScanReset Frontend

Production-ready Next.js reset password frontend for ScanPay.

## Local setup

1. Install dependencies:
   npm install

2. Create env file:
   Copy `.env.example` to `.env.local` and set your backend URL.

3. Run dev server:
   npm run dev

4. Open:
   http://localhost:3000/reset-password?token=test-token

## Deploy to Vercel

1. Push this folder to GitHub.
2. Import project in Vercel.
3. Add env var:
   - `NEXT_PUBLIC_API_BASE_URL=https://your-backend-domain.com`
4. Deploy.
