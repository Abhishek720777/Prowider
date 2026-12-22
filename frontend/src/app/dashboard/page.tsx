"use client";

import { useCallback, useEffect, useState } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { API_URL, apiFetch } from "@/lib/api";
import "@/styles/Dashboard.css";

interface LeadItem {
  assignmentId: number;
  leadId: number;
  customerName: string;
  mobileNumber: string;
  city: string;
  serviceType: string;
  description: string;
  assignedAt: string;
  notificationStatus: string;
}

interface ProviderDashboardItem {
  id: number;
  code: string;
  name: string;
  servicesOffered: string[];
  monthlyQuota: number;
  leadsReceivedCount: number;
  remainingQuota: number;
  active: boolean;
  subscriptionStatus: string;
  totalMatchingLeads: number;
  leads: LeadItem[];
}

export default function DashboardPage() {
  const [providers, setProviders] = useState<ProviderDashboardItem[]>([]);
  const [search, setSearch] = useState("");
  const [serviceCode, setServiceCode] = useState("");
  const [page, setPage] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        size: "5",
      });
      if (search.trim()) params.set("search", search.trim());
      if (serviceCode) params.set("serviceCode", serviceCode);

      const data = await apiFetch<ProviderDashboardItem[]>(
        `/api/dashboard/providers?${params.toString()}`
      );
      setProviders(data);
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, serviceCode]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_URL}/ws`),
      reconnectDelay: 3000,
      onConnect: () => {
        setWsConnected(true);
        client.subscribe("/topic/dashboard", () => {
          fetchDashboard();
        });
      },
      onDisconnect: () => setWsConnected(false),
      onStompError: () => setWsConnected(false),
    });

    client.activate();
    return () => {
      client.deactivate();
    };
  }, [fetchDashboard]);

  return (
    <div>
      <div className="dashboard-header">
        <h1 className="dashboard-title">Provider Dashboard</h1>
        <div className="ws-badge">
          <span className={`ws-dot ${wsConnected ? "connected" : ""}`} />
          {wsConnected ? "Live WebSocket Connected" : "Connecting to WebSocket..."}
        </div>
      </div>

      <div className="dashboard-controls">
        <input
          className="control-input"
          type="text"
          placeholder="Search leads by customer name, mobile, city, or description..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <select
          className="control-select"
          value={serviceCode}
          onChange={(e) => {
            setServiceCode(e.target.value);
            setPage(0);
          }}
        >
          <option value="">All Services</option>
          <option value="SERVICE_1">Service 1</option>
          <option value="SERVICE_2">Service 2</option>
          <option value="SERVICE_3">Service 3</option>
        </select>
      </div>

      {loading ? (
        <p>Loading providers...</p>
      ) : (
        <div className="providers-grid">
          {providers.map((p) => (
            <div key={p.id} className="provider-card">
              <div className="provider-top">
                <div>
                  <div className="provider-name">{p.name}</div>
                  <div className="provider-services">
                    Services: {p.servicesOffered.join(", ")}
                  </div>
                </div>
                <span className={`status-pill ${p.active ? "active" : "inactive"}`}>
                  {p.active ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="quota-row">
                <div className="quota-item">
                  <span className="quota-label">Monthly Quota</span>
                  <span className="quota-value">{p.monthlyQuota}</span>
                </div>
                <div className="quota-item">
                  <span className="quota-label">Leads Received</span>
                  <span className="quota-value">{p.leadsReceivedCount}</span>
                </div>
                <div className="quota-item">
                  <span className="quota-label">Remaining Quota</span>
                  <span className="quota-value">{p.remainingQuota}</span>
                </div>
              </div>

              <div className="leads-list">
                {p.leads.length === 0 ? (
                  <div className="empty-leads">No matching leads received yet.</div>
                ) : (
                  p.leads.map((lead) => (
                    <div key={lead.assignmentId} className="lead-item">
                      <div className="lead-item-header">
                        <span>
                          {lead.customerName} ({lead.mobileNumber})
                        </span>
                        <span>{lead.serviceType}</span>
                      </div>
                      <div className="lead-meta">
                        City: {lead.city} | Received:{" "}
                        {new Date(lead.assignedAt).toLocaleString()} | Notification:{" "}
                        {lead.notificationStatus}
                      </div>
                      <div className="lead-desc">{lead.description}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pagination-bar">
        <button
          className="page-btn"
          disabled={page === 0}
          onClick={() => setPage((prev) => Math.max(0, prev - 1))}
        >
          Previous Page
        </button>
        <span>Page {page + 1}</span>
        <button
          className="page-btn"
          onClick={() => setPage((prev) => prev + 1)}
        >
          Next Page
        </button>
      </div>
    </div>
  );
}
