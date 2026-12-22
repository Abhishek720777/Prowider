"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "@/styles/Navbar.css";

export default function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: "/request-service", label: "Request Service" },
    { href: "/dashboard", label: "Provider Dashboard" },
    { href: "/test-tools", label: "Test Tools" },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="navbar-brand">
          Prowider
        </Link>
        <nav className="navbar-links">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-link ${pathname === link.href ? "active" : ""}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
