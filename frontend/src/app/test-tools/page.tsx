"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import "@/styles/TestTools.css";

interface ProviderItem {
  id: number;
  name: string;
  monthlyQuota: number;
  leadsReceivedCount: number;
  remainingQuota: number;
  active: boolean;
}

interface PendingLead {
  id: number;
  customerName: string;
  mobileNumber: string;
  pendingReason: string;
  service: { name: string };
}

interface FailedNotification {
  id: number;
  notificationError: string;
  provider: { name: string };
  lead: { id: number; customerName: string };
}

export default function TestToolsPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [serviceCode, setServiceCode] = useState("SERVICE_1");
  const [providerId, setProviderId] = useState(1);
  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [pendingLeads, setPendingLeads] = useState<PendingLead[]>([]);
  const [failedNotifs, setFailedNotifs] = useState<FailedNotification[]>([]);
  const [output, setOutput] = useState<string>("Ready. Click any test action above.");
  const [busy, setBusy] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const [provData, pendData, failData] = await Promise.all([
        apiFetch<ProviderItem[]>("/api/dashboard/providers"),
        apiFetch<PendingLead[]>("/api/test-tools/pending-leads"),
        apiFetch<FailedNotification[]>("/api/test-tools/failed-notifications"),
      ]);
      setProviders(provData);
      setPendingLeads(pendData);
      setFailedNotifs(failData);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    apiFetch<{ authenticated: boolean }>("/api/auth/me")
      .then((res) => {
        if (!res.authenticated) {
          router.push("/login");
        } else {
          setAuthorized(true);
          loadState();
        }
      })
      .catch(() => router.push("/login"));
  }, [router, loadState]);

  async function runAction(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      const res = await fn();
      setOutput(JSON.stringify(res, null, 2));
      await loadState();
    } catch (err) {
      setOutput(JSON.stringify({ error: err instanceof Error ? err.message : "Action failed" }, null, 2));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (!authorized) {
    return <p>Checking authentication...</p>;
  }

  return (
    <div>
      <div className="tools-header">
        <h1 className="tools-title">Admin Test Tools &amp; Webhook Simulator</h1>
        <button className="logout-btn" onClick={handleLogout}>
          Sign Out
        </button>
      </div>

      <div className="tools-grid">
        <div className="tool-card">
          <h2 className="tool-card-title">Lead Generation &amp; Concurrency</h2>
          <div className="tool-controls">
            <select
              className="tool-select"
              value={serviceCode}
              onChange={(e) => setServiceCode(e.target.value)}
            >
              <option value="SERVICE_1">Service 1</option>
              <option value="SERVICE_2">Service 2</option>
              <option value="SERVICE_3">Service 3</option>
            </select>
          </div>
          <div className="tool-controls">
            <button
              className="tool-btn"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch(`/api/test-tools/generate-leads?count=1&serviceCode=${serviceCode}`, {
                    method: "POST",
                  })
                )
              }
            >
              Generate 1 Test Lead
            </button>
            <button
              className="tool-btn"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch(`/api/test-tools/generate-leads?count=10&serviceCode=${serviceCode}`, {
                    method: "POST",
                  })
                )
              }
            >
              Generate 10 Simultaneous
            </button>
            <button
              className="tool-btn"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch(`/api/test-tools/generate-leads?count=20&serviceCode=${serviceCode}`, {
                    method: "POST",
                  })
                )
              }
            >
              Generate 20 Simultaneous
            </button>
            <button
              className="tool-btn secondary"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch(
                    `/api/test-tools/generate-leads?count=1&serviceCode=${serviceCode}&simulateNotificationFailure=true`,
                    { method: "POST" }
                  )
                )
              }
            >
              Generate Lead (Fail Notification)
            </button>
          </div>
        </div>

        <div className="tool-card">
          <h2 className="tool-card-title">Subscription &amp; Payment Webhooks</h2>
          <div className="tool-controls">
            <select
              className="tool-select"
              value={providerId}
              onChange={(e) => setProviderId(Number(e.target.value))}
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Used: {p.leadsReceivedCount}/{p.monthlyQuota})
                </option>
              ))}
            </select>
          </div>
          <div className="tool-controls">
            <button
              className="tool-btn"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch("/api/test-tools/simulate-payment", {
                    method: "POST",
                    body: JSON.stringify({ providerId, mode: "SUCCESS" }),
                  })
                )
              }
            >
              Simulate Successful Payment
            </button>
            <button
              className="tool-btn secondary"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch("/api/test-tools/simulate-payment", {
                    method: "POST",
                    body: JSON.stringify({ providerId, mode: "FAILED" }),
                  })
                )
              }
            >
              Simulate Failed Payment
            </button>
            <button
              className="tool-btn secondary"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch("/api/test-tools/simulate-payment", {
                    method: "POST",
                    body: JSON.stringify({ providerId, mode: "DUPLICATE" }),
                  })
                )
              }
            >
              Trigger Duplicate Webhook
            </button>
            <button
              className="tool-btn danger"
              disabled={busy}
              onClick={() =>
                runAction(() =>
                  apiFetch("/api/test-tools/simulate-payment", {
                    method: "POST",
                    body: JSON.stringify({ providerId, mode: "INVALID_SIGNATURE" }),
                  })
                )
              }
            >
              Test Invalid Signature
            </button>
          </div>
        </div>
      </div>

      <pre className="result-box">{output}</pre>

      <div className="tools-grid">
        <div className="tool-card">
          <h2 className="tool-card-title">Provider Quotas &amp; Status</h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Used / Quota</th>
                <th>Remaining</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {providers.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.leadsReceivedCount} / {p.monthlyQuota}</td>
                  <td>{p.remainingQuota}</td>
                  <td>{p.active ? "Active" : "Inactive"}</td>
                  <td>
                    <button
                      className="tool-btn secondary"
                      disabled={busy}
                      onClick={() =>
                        runAction(() =>
                          apiFetch(`/api/test-tools/providers/${p.id}/toggle-active`, {
                            method: "POST",
                          })
                        )
                      }
                    >
                      Toggle
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="tool-card">
          <h2 className="tool-card-title">Pending Allocations ({pendingLeads.length})</h2>
          {pendingLeads.length === 0 ? (
            <p>No pending allocations.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Reason</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingLeads.map((l) => (
                  <tr key={l.id}>
                    <td>#{l.id} {l.customerName} ({l.service.name})</td>
                    <td>{l.pendingReason}</td>
                    <td>
                      <button
                        className="tool-btn"
                        disabled={busy}
                        onClick={() =>
                          runAction(() =>
                            apiFetch(`/api/test-tools/retry-lead/${l.id}`, { method: "POST" })
                          )
                        }
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2 className="tool-card-title" style={{ marginTop: "20px" }}>
            Failed Notifications ({failedNotifs.length})
          </h2>
          {failedNotifs.length === 0 ? (
            <p>No failed notifications.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Lead</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {failedNotifs.map((n) => (
                  <tr key={n.id}>
                    <td>{n.provider.name}</td>
                    <td>#{n.lead.id} {n.lead.customerName}</td>
                    <td>
                      <button
                        className="tool-btn"
                        disabled={busy}
                        onClick={() =>
                          runAction(() =>
                            apiFetch(`/api/test-tools/retry-notification/${n.id}`, {
                              method: "POST",
                            })
                          )
                        }
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
