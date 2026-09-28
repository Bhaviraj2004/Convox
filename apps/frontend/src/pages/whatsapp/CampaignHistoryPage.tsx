import { useState, useEffect } from 'react';
import { Play, BarChart2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function WhatsAppCampaignHistoryPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCampaigns = () => {
    setIsLoading(true);
    fetch('http://localhost:3020/api/campaigns')
      .then(res => res.json())
      .then(data => {
        // Filter only WhatsApp campaigns
        const waCampaigns = data.filter((c: any) => c.platform === 'whatsapp');
        setCampaigns(waCampaigns);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const handleRelaunch = async (id: string) => {
    if (!confirm('Are you sure you want to re-launch this campaign? This will retry failed messages.')) return;
    try {
      const res = await fetch(`http://localhost:3020/api/campaigns/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'retry' })
      });
      const data = await res.json();
      if (data.success) {
        alert('Campaign re-launched successfully!');
        fetchCampaigns();
      } else {
        alert('Failed to re-launch: ' + data.error);
      }
    } catch (err) {
      console.error(err);
      alert('Error re-launching campaign');
    }
  };

  return (
    <div className="animate-fade-in">
      <h1>WhatsApp Campaigns Analytics</h1>
      <p className="subtitle">View all your WhatsApp campaigns, check dynamic analytics based on leads, and re-launch them.</p>

      <div className="glass-panel" style={{ padding: '0' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--glass-border)', textAlign: 'left' }}>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 500 }}>Name</th>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 500 }}>Date</th>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 500 }}>Status</th>
              <th style={{ padding: '16px', color: 'var(--text-secondary)', fontWeight: 500, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Loading campaigns...
                </td>
              </tr>
            ) : campaigns.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No WhatsApp campaigns found.
                </td>
              </tr>
            ) : campaigns.map((c) => (
              <tr key={c.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                <td style={{ padding: '16px', fontWeight: 500 }}>{c.name}</td>
                <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                  {new Date(c.createdAt).toLocaleDateString()}
                </td>
                <td style={{ padding: '16px' }}>
                  <span style={{ 
                    display: 'inline-block', 
                    padding: '4px 8px', 
                    borderRadius: '12px', 
                    fontSize: '12px',
                    background: c.status === 'running' ? 'rgba(0,168,132,0.1)' : 'rgba(255,255,255,0.05)',
                    color: c.status === 'running' ? '#00a884' : 'var(--text-secondary)'
                  }}>
                    {c.status}
                  </span>
                  <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                    {c._count?.logs || 0} messages queued
                  </div>
                </td>
                <td style={{ padding: '16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <Link to={`/campaigns/${c.id}/analytics`} className="btn" style={{ textDecoration: 'none', padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', marginRight: '8px', background: 'var(--accent-primary)', color: 'var(--bg-primary)' }}>
                    <BarChart2 size={14} /> Analytics
                  </Link>
                  <button onClick={() => handleRelaunch(c.id)} className="btn" style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid var(--glass-border)', cursor: 'pointer' }}>
                    <Play size={14} /> Re-launch
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
