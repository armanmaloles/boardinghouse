import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/clerk-react";

const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const Payments = () => {
  const { getToken } = useAuth();
  const [tenants, setTenants] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1024);
  const getApi = async () => {
    const token = await getToken();
    return axios.create({ baseURL: import.meta.env.VITE_API_BASE || "http://localhost:5000/api", headers: { Authorization: `Bearer ${token}` } });
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const api = await getApi();
      const tRes = await api.get("/tenants");
      const pRes = await api.get("/payments");
      const tenantsData = tRes.data?.data ?? tRes.data ?? [];
      const activeTenants = tenantsData.filter((t) => t.isActive !== false);

      setTenants(activeTenants);
      setPayments(pRes.data?.data ?? pRes.data ?? []);
    } catch (error) {
      console.error("Error loading payments", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const monthKeys = Array.from({ length: 12 }, (_, i) => `${year}-${String(i+1).padStart(2, "0")}`);

  const paymentMap = useMemo(() => {
    const map = {};
    payments.forEach((p) => {
      if (!p || !p.tenant) return;
      map[`${p.tenant._id}_${p.month}`] = p;
    });
    return map;
  }, [payments]);
  const [confirming, setConfirming] = useState(null); 

  const toggleCell = async (tenantId, monthKey, newPaid) => {
    try {
      const api = await getApi();
      const existing = paymentMap[`${tenantId}_${monthKey}`];

      if (existing) {
        await api.put(`/payments/${existing._id}`, { paid: newPaid });
      } else {
        await api.post(`/payments`, { tenantId, month: monthKey, paid: newPaid });
      }

      setConfirming(null);
      await fetchData();
    } catch (err) {
      console.error("Failed to toggle cell", err);
      setConfirming(null);
    }
  };

  if (loading) return <div style={{ padding: 12 }}>Loading...</div>;

  // If there are no active tenants, inform the user and link to the tenant list
  if (!loading && tenants.length === 0) {
    return (
      <div>
        <h2 style={{ marginTop: 0, marginBottom: 10 }}>Payments</h2>
        <div style={{ padding: 16, border: "1px solid var(--border)", borderRadius: 8, background: "var(--card)" }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>No active tenants</div>
          <div style={{ color: "var(--muted)", marginBottom: 12 }}>There are no active tenants. Add or activate tenants in the Tenant List to manage payments.</div>
        </div>
      </div>
    );
  }

  const isMobile = width < 768;

  return (
    <div>
      <h2 style={{ marginTop: 0 }}>Payments</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <button
          onClick={() => setYear((y) => y - 1)}
          style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', cursor: 'pointer' }}
        >
          ‹
        </button>
        <div style={{ fontWeight: 700 }}>{year}</div>
        <button
          onClick={() => setYear((y) => y + 1)}
          disabled={year >= currentYear}
          style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)', background: year >= currentYear ? 'var(--unpaid-bg)' : 'var(--card)', cursor: year >= currentYear ? 'not-allowed' : 'pointer' }}
        >
          ›
        </button>
        <button
          onClick={() => setYear(currentYear)}
          style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--card)', cursor: 'pointer' }}
        >
          Today
        </button>
      </div>

      {!isMobile ? (
        <div style={{ overflow: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
          <table style={{ borderCollapse: "collapse", minWidth: 900, width: "100%" }}>
            <thead>
              <tr>
                  <th style={{ position: "sticky", left: 0, top: 0, zIndex: 3, background: "var(--card)", padding: 12, textAlign: 'left' }}>Active Tenant</th>
                {monthKeys.map((mk, i) => (
                  <th key={mk} style={{ position: "sticky", top: 0, background: "var(--header-bg)", color: "var(--table-head-text)", padding: 12, minWidth: 100 }}>
                    <div style={{ textAlign: "center" }}>{months[i]}<div style={{ fontSize: 12 }}>{year}</div></div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {tenants.map((t) => (
                <tr key={t._id} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ position: "sticky", left: 0, background: "var(--card)", padding: 12, borderRight: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ fontWeight: 700 }}>{t.fullName}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>₱{Number(t.monthlyRent || 0).toLocaleString()}</div>
                  </td>

                  {monthKeys.map((mk) => {
                    const payment = paymentMap[`${t._id}_${mk}`];
                    const paid = payment?.paid;
                    const isConfirming = confirming && confirming.tenantId === t._id && confirming.monthKey === mk;
                    const bg = paid ? "var(--paid-bg)" : "var(--unpaid-bg)";

                    const moveInKey = t.moveInDate ? `${new Date(t.moveInDate).getFullYear()}-${String(new Date(t.moveInDate).getMonth()+1).padStart(2,'0')}` : null;
                    const beforeMoveIn = moveInKey ? mk < moveInKey : false;

                    return (
                      <td key={mk} style={{ padding: 8, borderBottom: "1px solid var(--border)" }}>
                        {beforeMoveIn ? (
                          <div style={{ color: 'var(--muted)', textAlign: 'center', padding: 8 }}>-</div>
                        ) : isConfirming ? (
                          <div style={{ display: "flex", flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
                            <div style={{ fontSize: 13, color: "var(--text)", marginRight: 6 }}>
                              Change to {!confirming.currentPaid ? "Paid" : "Unpaid"}?
                            </div>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                              <button
                                onClick={() => toggleCell(t._id, mk, !confirming.currentPaid)}
                                style={{ padding: "6px 10px", background: "var(--success)", color: "var(--on-primary)", border: "none", borderRadius: 6 }}
                              >
                                Yes
                              </button>
                              <button
                                onClick={() => setConfirming(null)}
                                style={{ padding: "6px 10px", background: "var(--danger)", color: "var(--on-primary)", border: "none", borderRadius: 6 }}
                              >
                                No
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={() => setConfirming({ tenantId: t._id, monthKey: mk, currentPaid: !!paid })}
                            style={{ cursor: "pointer", background: bg, padding: 10, borderRadius: 6, textAlign: "center", minWidth: 48 }}
                            title={payment ? `Paid: ${payment.paid}` : "No payment record"}
                          >
                            <div style={{ fontWeight: 700, color: paid ? "var(--success)" : "var(--danger)", fontSize: 16 }}>{paid ? "✓" : "✕"}</div>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {tenants.map((t) => (
            <div key={t._id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, background: 'var(--card)' }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <div>
                  <div style={{ fontWeight: 700 }}>{t.fullName}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>₱{Number(t.monthlyRent || 0).toLocaleString()}</div>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Year {year}</div>
              </div>

              <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6 }}>
                {monthKeys.map((mk, i) => {
                  const payment = paymentMap[`${t._id}_${mk}`];
                  const paid = payment?.paid;
                  const isConfirming = confirming && confirming.tenantId === t._id && confirming.monthKey === mk;
                  const bg = paid ? "var(--paid-bg)" : "var(--unpaid-bg)";

                  const moveInKey = t.moveInDate ? `${new Date(t.moveInDate).getFullYear()}-${String(new Date(t.moveInDate).getMonth()+1).padStart(2,'0')}` : null;
                  const beforeMoveIn = moveInKey ? mk < moveInKey : false;

                  return (
                    <div key={mk} style={{ minWidth: 84 }}>
                      {beforeMoveIn ? (
                        <div style={{ textAlign: 'center', padding: 10, color: 'var(--muted)' }}>{months[i].slice(0,3)}<div style={{fontSize:12}}> -</div></div>
                      ) : isConfirming ? (
                        <div style={{ display: "flex", flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
                          <div style={{ fontSize: 12, marginRight: 6 }}>Change to {!confirming.currentPaid ? "Paid" : "Unpaid"}?</div>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <button onClick={() => toggleCell(t._id, mk, !confirming.currentPaid)} style={{ padding: "6px 8px", background: "var(--success)", color: "var(--on-primary)", border: "none", borderRadius: 6 }}>Yes</button>
                            <button onClick={() => setConfirming(null)} style={{ padding: "6px 8px", background: "var(--danger)", color: "var(--on-primary)", border: "none", borderRadius: 6 }}>No</button>
                          </div>
                        </div>
                      ) : (
                        <div onClick={() => setConfirming({ tenantId: t._id, monthKey: mk, currentPaid: !!paid })} style={{ cursor: "pointer", background: bg, padding: 10, borderRadius: 6, textAlign: "center" }}>
                          <div style={{ fontWeight: 700, color: paid ? "var(--success)" : "var(--danger)", fontSize: 16 }}>{months[i].slice(0,3)}</div>
                          <div style={{ fontSize: 12 }}>{paid ? "✓" : "✕"}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Payments;
               
