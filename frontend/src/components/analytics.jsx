import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import { useAuth } from '@clerk/clerk-react'

const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const Analytics = () => {
  const { getToken } = useAuth();
  const [tenants, setTenants] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [width, setWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  const getApi = async () => {
    const token = await getToken();
    return axios.create({ baseURL: import.meta.env.VITE_API_BASE || 'http://localhost:5000/api', headers: { Authorization: `Bearer ${token}` } });
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const api = await getApi();
      // Request all tenants so moved-out or pending tenants with analytics fields
      // (e.g. lastPaidMonth) are included in calculations.
      const tRes = await api.get('/tenants?all=true');
      const pRes = await api.get('/payments');
      const tenantsData = tRes.data?.data ?? tRes.data ?? [];
      setTenants(tenantsData);
      setPayments(pRes.data?.data ?? pRes.data ?? []);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const monthKeys = Array.from({ length: 12 }, (_, i) => `${year}-${String(i+1).padStart(2,'0')}`);

  const paymentMap = useMemo(() => {
    const map = {};
    payments.forEach(p => {
      if (!p || !p.tenant) return;
      map[`${p.tenant._id}_${p.month}`] = p;
    });
    return map;
  }, [payments]);

  const totals = useMemo(() => {
    const monthTotals = monthKeys.map(() => ({ total: 0, paid: 0, unpaid: 0, totalAmount: 0, paidAmount: 0, unpaidAmount: 0, paidNames: [], unpaidNames: [] }));
    tenants.forEach(t => {
      const rent = Number(t.monthlyRent) || 0;
      const moveInKey = t.moveInDate ? `${new Date(t.moveInDate).getFullYear()}-${String(new Date(t.moveInDate).getMonth()+1).padStart(2,'0')}` : null;

      let lastActiveKey = null;
      if (t.lastPaidMonth) {
        lastActiveKey = t.lastPaidMonth;
      } else if (t.moveOutDate) {
        const d = new Date(t.moveOutDate);
        lastActiveKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      } else if (t.status === 'Moved Out') {
        const d = new Date(); d.setMonth(d.getMonth() - 1);
        lastActiveKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      } else {
        lastActiveKey = monthKeys[monthKeys.length - 1];
      }

      monthKeys.forEach((mk, idx) => {
        if (moveInKey && mk < moveInKey) return;
        if (lastActiveKey && mk > lastActiveKey) return;

        monthTotals[idx].total += 1;
        monthTotals[idx].totalAmount += rent;
        const p = paymentMap[`${t._id}_${mk}`];
        if (p && p.paid) {
          monthTotals[idx].paid += 1;
          monthTotals[idx].paidAmount += rent;
          monthTotals[idx].paidNames.push(t.fullName || t._id);
        } else {
          monthTotals[idx].unpaid += 1;
          monthTotals[idx].unpaidAmount += rent;
          monthTotals[idx].unpaidNames.push(t.fullName || t._id);
        }
      });
    });
    const overall = monthTotals.reduce((acc, m) => ({
      total: acc.total + m.total,
      paid: acc.paid + m.paid,
      unpaid: acc.unpaid + m.unpaid,
      totalAmount: acc.totalAmount + m.totalAmount,
      paidAmount: acc.paidAmount + m.paidAmount,
      unpaidAmount: acc.unpaidAmount + m.unpaidAmount,
    }), { total:0, paid:0, unpaid:0, totalAmount:0, paidAmount:0, unpaidAmount:0 });
    return { monthTotals, overall };
  }, [tenants, paymentMap, monthKeys]);

  if (loading) return <div style={{ padding: 12 }}>Loading analytics...</div>;

  const isMobile = width < 768;

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ marginTop: 0 }}>Analytics</h2>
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
        <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
          <table style={{ borderCollapse: 'collapse', minWidth: 720, width: '100%' }}>
            <thead>
              <tr>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Month</th>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Total Tenant</th>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Paid</th>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Unpaid</th>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Total Rent</th>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Paid Amt</th>
                <th style={{ position: 'sticky', top: 0, background: 'var(--card)', color: 'var(--text)', padding: 12, borderBottom: '1px solid var(--border)' }}>Unpaid Amt</th>
              </tr>
            </thead>
            <tbody>
              {totals.monthTotals.map((m, i) => (
                <React.Fragment key={i}>
                  <tr style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: 12 }}>
                      {months[i]}
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{year}</div>
                    </td>
                    <td style={{ padding: 12, textAlign: 'center' }}>{m.total}</td>
                    <td style={{ padding: 12, textAlign: 'center', color: 'var(--success)', fontWeight: 700 }}>{m.paid}</td>
                    <td style={{ padding: 12, textAlign: 'center', color: 'var(--danger)', fontWeight: 700 }}>{m.unpaid}</td>
                    <td style={{ padding: 12, textAlign: 'center' }}>₱{m.totalAmount.toLocaleString()}</td>
                    <td style={{ padding: 12, textAlign: 'center', color: 'var(--success)', fontWeight: 700 }}>₱{m.paidAmount.toLocaleString()}</td>
                    <td style={{ padding: 12, textAlign: 'center', color: 'var(--danger)', fontWeight: 700 }}>₱{m.unpaidAmount.toLocaleString()}</td>
                    <td colSpan={7}></td>
                  </tr>

                  <tr style={{ background: 'var(--unpaid-bg)' }}>
                    <td colSpan={10} style={{ padding: 8, fontSize: 13, color: 'var(--muted)' }}>
                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                        <div><strong>Paid:</strong> {m.paidNames && m.paidNames.length ? m.paidNames.join(', ') : '—'}</div>
                        <div><strong>Unpaid:</strong> {m.unpaidNames && m.unpaidNames.length ? m.unpaidNames.join(', ') : '—'}</div>
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td style={{ padding: 12, fontWeight: 700 }}>Total</td>
                <td style={{ padding: 12, textAlign: 'center', fontWeight: 700 }}>{totals.overall.total}</td>
                <td style={{ padding: 12, textAlign: 'center', color: 'var(--success)', fontWeight: 800 }}>{totals.overall.paid}</td>
                <td style={{ padding: 12, textAlign: 'center', color: 'var(--danger)', fontWeight: 800 }}>{totals.overall.unpaid}</td>
                <td style={{ padding: 12, textAlign: 'center', fontWeight: 800 }}>₱{totals.overall.totalAmount.toLocaleString()}</td>
                <td style={{ padding: 12, textAlign: 'center', color: 'var(--success)', fontWeight: 800 }}>₱{totals.overall.paidAmount.toLocaleString()}</td>
                <td style={{ padding: 12, textAlign: 'center', color: 'var(--danger)', fontWeight: 800 }}>₱{totals.overall.unpaidAmount.toLocaleString()}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {totals.monthTotals.map((m, i) => (
            <div key={i} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 10, background: 'var(--card)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ fontWeight: 700 }}>{months[i]} {year}</div>
                <div style={{ color: 'var(--muted)' }}>Total: {m.total}</div>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  <div style={{ color: 'var(--success)', fontWeight: 700 }}>Paid: {m.paid}</div>
                  <div style={{ color: 'var(--danger)', fontWeight: 700 }}>Unpaid: {m.unpaid}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>Total Rent</div>
                  <div style={{ fontWeight: 700 }}>₱{m.totalAmount.toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Paid / Unpaid</div>
                  <div><span style={{ color: 'var(--success)', fontWeight: 700 }}>₱{m.paidAmount.toLocaleString()}</span> <span style={{ marginLeft: 8, color: 'var(--danger)', fontWeight: 700 }}>₱{m.unpaidAmount.toLocaleString()}</span></div>
                </div>
              </div>

              <div style={{ marginTop: 8, background: 'var(--unpaid-bg)', padding: 8, borderRadius: 6 }}>
                <div style={{ fontSize: 13, color: 'var(--muted)' }}><strong>Paid:</strong> {m.paidNames && m.paidNames.length ? m.paidNames.join(', ') : '—'}</div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 6 }}><strong>Unpaid:</strong> {m.unpaidNames && m.unpaidNames.length ? m.unpaidNames.join(', ') : '—'}</div>
              </div>
            </div>
          ))}

          <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 10, background: 'var(--card)' }}>
            <div style={{ fontWeight: 800 }}>Overall</div>
            <div style={{ display: 'flex', gap: 12, marginTop: 6, justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div>Total: {totals.overall.total}</div>
                <div style={{ color: 'var(--success)', fontWeight: 700 }}>Paid: {totals.overall.paid}</div>
                <div style={{ color: 'var(--danger)', fontWeight: 700 }}>Unpaid: {totals.overall.unpaid}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Total Rent</div>
                <div style={{ fontWeight: 800 }}>₱{totals.overall.totalAmount.toLocaleString()}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Paid / Unpaid</div>
                <div><span style={{ color: 'var(--success)', fontWeight: 800 }}>₱{totals.overall.paidAmount.toLocaleString()}</span> <span style={{ marginLeft: 8, color: 'var(--danger)', fontWeight: 800 }}>₱{totals.overall.unpaidAmount.toLocaleString()}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Analytics