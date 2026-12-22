"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import "@/styles/RequestService.css";

interface LeadResponse {
  id: number;
  status: string;
  pendingReason: string;
  assignedProviders: string[];
  service: string;
}

export default function RequestServicePage() {
  const [customerName, setCustomerName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [city, setCity] = useState("");
  const [serviceCode, setServiceCode] = useState("SERVICE_1");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<LeadResponse | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await apiFetch<LeadResponse>("/api/leads", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          mobileNumber,
          city,
          serviceCode,
          description,
        }),
      });
      setResult(data);
      setCustomerName("");
      setMobileNumber("");
      setCity("");
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit enquiry");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="enquiry-wrapper">
      <h1 className="enquiry-title">Request a Service</h1>
      <p className="enquiry-subtitle">
        Submit your requirement and we will automatically connect you with 3 eligible service providers.
      </p>

      <form className="enquiry-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="customerName">Customer Name</label>
          <input
            id="customerName"
            className="form-input"
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Aarav Sharma"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="mobileNumber">Mobile Number</label>
          <input
            id="mobileNumber"
            className="form-input"
            type="tel"
            required
            pattern="[0-9]{10}"
            minLength={10}
            maxLength={10}
            title="Please enter a valid 10-digit mobile number"
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="e.g. 9999999999"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="city">City</label>
          <input
            id="city"
            className="form-input"
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Bengaluru"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="serviceCode">Service Type</label>
          <select
            id="serviceCode"
            className="form-select"
            value={serviceCode}
            onChange={(e) => setServiceCode(e.target.value)}
          >
            <option value="SERVICE_1">Service 1</option>
            <option value="SERVICE_2">Service 2</option>
            <option value="SERVICE_3">Service 3</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="description">Description of the Requirement</label>
          <textarea
            id="description"
            className="form-textarea"
            required
            minLength={10}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you need (10–500 characters)..."
          />
        </div>

        <button className="submit-btn" type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit Enquiry"}
        </button>
      </form>

      {error && <div className="alert-error">{error}</div>}

      {result && result.status === "ALLOCATED" && (
        <div className="alert-success">
          <strong>Enquiry #{result.id} Submitted!</strong> Assigned to:{" "}
          {result.assignedProviders.join(", ")}
        </div>
      )}

      {result && result.status === "PENDING_ALLOCATION" && (
        <div className="alert-warning">
          <strong>Enquiry #{result.id} Saved as Pending Allocation:</strong>{" "}
          {result.pendingReason}
        </div>
      )}
    </div>
  );
}
