import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScanPay Reset Password",
  description: "Secure password reset flow for ScanPay users",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
