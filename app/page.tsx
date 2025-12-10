'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Service {
  id: number;
  title: string;
  start_time: string;
  created_at: string;
}

export default function Home() {
  const [services, setServices] = useState<Service[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newStartTime, setNewStartTime] = useState('10:00');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      setServices(data);
    } catch (error) {
      console.error('Failed to fetch services', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle, start_time: `${newStartDate}T${newStartTime}` }),
      });
      if (res.ok) {
        setNewTitle('');
        fetchServices();
      }
    } catch (error) {
      console.error('Failed to create service', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure?')) return;
    try {
      await fetch(`/api/services/${id}`, { method: 'DELETE' });
      fetchServices();
    } catch (error) {
      console.error('Failed to delete service', error);
    }
  };

  return (
    <main className="container dashboard-main" style={{ paddingTop: '2rem' }}>
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>PraisePath</h1>
      </header>

      <section style={{ marginBottom: '3rem', backgroundColor: 'var(--surface)', padding: '1.5rem', borderRadius: '8px' }}>
        <h2 style={{ marginBottom: '1rem' }}>Create New Service</h2>
        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }} className="create-service-form">
          <div style={{ flex: '1 1 250px' }} className="form-group">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Service Title</label>
            <input
              type="text"
              className="input"
              style={{ width: '100%' }}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Sunday Service"
              required
            />
          </div>
          <div style={{ flex: '0 1 150px' }} className="form-group">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Date</label>
            <input
              type="date"
              className="input"
              style={{ width: '100%' }}
              value={newStartDate}
              onChange={(e) => setNewStartDate(e.target.value)}
              required
            />
          </div>
          <div style={{ flex: '0 1 120px' }} className="form-group">
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Start Time</label>
            <input
              type="time"
              className="input"
              value={newStartTime}
              onChange={(e) => setNewStartTime(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary form-submit">Create Service</button>
        </form>
        <style jsx>{`
          @media (max-width: 870px) {
            .dashboard-main {
              padding-bottom: 80px !important;
            }
            .create-service-form {
              flex-direction: column;
              align-items: stretch !important;
            }
            .form-group {
              flex: 1 1 auto !important;
              width: 100%;
            }
            .form-submit {
              width: 100%;
              margin-top: 1rem;
            }
          }
        `}</style>
      </section>

      <section>
        <h2 style={{ marginBottom: '1rem' }}>Upcoming Services</h2>
        {loading ? (
          <p>Loading...</p>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {services.map((service) => (
              <div
                key={service.id}
                className="service-box"
                style={{
                  backgroundColor: 'var(--surface)',
                  padding: '1rem',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <Link href={`/service/${service.id}/view`} style={{
                  flex: 1,
                  textDecoration: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  display: 'block' // Ensure it takes full width
                }}>
                  <div>
                    <h3 style={{ marginBottom: '0.25rem' }}>{service.title}</h3>
                    <p style={{ color: 'var(--on-surface)', opacity: 0.7 }}>
                      {(() => {
                        const dateTime = new Date(service.start_time);
                        const dateStr = dateTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                        const timeStr = dateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                        return `${dateStr} at ${timeStr}`;
                      })()}
                    </p>
                  </div>
                </Link>
                <div className="desktop-only" style={{ display: 'flex', gap: '0.5rem' }}>
                  <Link href={`/service/${service.id}/view`} className="btn" style={{ backgroundColor: 'var(--primary)', color: 'black' }}>
                    View
                  </Link>
                  <Link href={`/service/${service.id}/edit`} className="btn" style={{ backgroundColor: 'var(--secondary)', color: 'black' }}>
                    Edit
                  </Link>
                  <Link href={`/service/${service.id}/live`} className="btn" style={{ backgroundColor: '#f44336', color: 'white' }}>
                    Live
                  </Link>
                  <Link href={`/service/${service.id}/controller`} className="btn" style={{ backgroundColor: '#2196f3', color: 'white' }}>
                    Controller
                  </Link>
                  <button onClick={() => handleDelete(service.id)} className="btn" style={{ border: '1px solid var(--error)', color: 'var(--error)', marginLeft: '1rem' }}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {services.length === 0 && <p>No services found.</p>}
          </div>
        )}
      </section>
    </main>
  );
}
