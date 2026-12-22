import type { Metadata } from "next";
import "@/styles/globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Prowider – Lead Generation & Automatic Distribution",
  description: "Automated lead generation and real-time provider distribution platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main className="page-container">{children}</main>
      </body>
    </html>
  );
}
