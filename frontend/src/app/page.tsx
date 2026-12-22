import Link from "next/link";
import "@/styles/HomePage.css";

export default function HomePage() {
  return (
    <section className="home-hero">
      <h1 className="home-title">Prowider Lead Distribution System</h1>
      <p className="home-subtitle">
        Submit service enquiries, automatically distribute leads to eligible providers with
        transactional quota enforcement, and monitor real-time updates via WebSockets.
      </p>
      <div className="home-actions">
        <Link href="/request-service" className="home-btn-primary">
          Submit Customer Enquiry
        </Link>
        <Link href="/dashboard" className="home-btn-secondary">
          Open Provider Dashboard
        </Link>
        <Link href="/test-tools" className="home-btn-secondary">
          Admin Test Tools
        </Link>
      </div>
    </section>
  );
}
