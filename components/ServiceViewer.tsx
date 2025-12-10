'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ServiceNavigation from './ServiceNavigation';

interface Item {
    id: number;
    service_id: number;
    title: string;
    description: string;
    duration: number;
    type: string;
    order_index: number;
    tech_audio: string;
    tech_video: string;
    tech_presenting: string;
    tech_lighting: string;
    calculatedTime?: string;
}

interface Service {
    id: number;
    title: string;
    start_time: string;
}

export default function ServiceViewer({ serviceId }: { serviceId: string }) {
    const [service, setService] = useState<Service | null>(null);
    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000); // Poll every 5 seconds
        return () => clearInterval(interval);
    }, [serviceId]);

    const fetchData = async () => {
        try {
            const [serviceRes, itemsRes] = await Promise.all([
                fetch(`/api/services/${serviceId}`),
                fetch(`/api/services/${serviceId}/items`)
            ]);

            if (serviceRes.ok && itemsRes.ok) {
                const serviceData = await serviceRes.json();
                const itemsData = await itemsRes.json();
                setService(serviceData);
                setItems(itemsData);
            }
        } catch (error) {
            console.error('Error fetching data', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateTimes = () => {
        if (!service) return [];
        // Parse the datetime string (YYYY-MM-DDTHH:mm)
        let currentTime = new Date(service.start_time);

        return items.map(item => {
            const timeStr = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            currentTime.setSeconds(currentTime.getSeconds() + item.duration);
            return { ...item, calculatedTime: timeStr };
        });
    };

    const itemsWithTime = calculateTimes();

    if (loading) return <div className="container">Loading...</div>;
    if (!service) return <div className="container">Service not found</div>;

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: 'var(--background)',
            color: 'var(--on-background)',
            display: 'flex',
            flexDirection: 'column'
        }} className="service-viewer-container">
            <header style={{
                padding: '1rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--surface)'
            }}>
                <div>
                    <div style={{ marginBottom: '1rem' }}>
                        <ServiceNavigation serviceId={serviceId} mode="view" />
                    </div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{service.title}</h1>
                    <p style={{ fontSize: '0.9rem', opacity: 0.7, marginTop: '0.25rem' }}>
                        {(() => {
                            const dateTime = new Date(service.start_time);
                            const dateStr = dateTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                            const timeStr = dateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                            return `${dateStr} at ${timeStr}`;
                        })()}
                    </p>
                </div>
            </header>

            <main style={{ flex: 1, padding: '2rem', overflowX: 'auto' }} className="service-viewer-main">
                <table className="desktop-only" style={{ width: '100%', minWidth: '1000px', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                            <th style={{ padding: '1rem', width: '80px' }}>Time</th>
                            <th style={{ padding: '1rem', width: '80px' }}>Dur</th>
                            <th style={{ padding: '1rem', width: '450px' }}>Item</th>
                            <th style={{ padding: '1rem' }}>Audio</th>
                            <th style={{ padding: '1rem' }}>Video</th>
                            <th style={{ padding: '1rem' }}>Presenting</th>
                            <th style={{ padding: '1rem' }}>Lighting</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsWithTime.map((item) => (
                            <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <td style={{ padding: '1rem', opacity: 0.7 }}>{item.calculatedTime}</td>
                                <td style={{ padding: '1rem' }}>
                                    {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <div style={{ fontWeight: 'bold' }}>{item.title}</div>
                                    <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>{item.description}</div>
                                </td>
                                <td style={{ padding: '1rem' }}>{item.tech_audio}</td>
                                <td style={{ padding: '1rem' }}>{item.tech_video}</td>
                                <td style={{ padding: '1rem' }}>{item.tech_presenting}</td>
                                <td style={{ padding: '1rem' }}>{item.tech_lighting}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Mobile Card View */}
                <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '80px' }}>
                    {itemsWithTime.map((item) => (
                        <div key={item.id} style={{
                            backgroundColor: 'var(--surface)',
                            borderRadius: '8px',
                            padding: '1rem',
                            border: '1px solid var(--border)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                <span style={{ opacity: 0.7, fontWeight: 'bold' }}>{item.calculatedTime}</span>
                                <span style={{ opacity: 0.7 }}>{Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}</span>
                            </div>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>{item.title}</h3>
                            {item.description && <p style={{ opacity: 0.8, marginBottom: '1rem', fontSize: '0.9rem' }}>{item.description}</p>}

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                {item.tech_audio && (
                                    <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '4px' }}>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase' }}>Audio</div>
                                        <div style={{ fontSize: '0.9rem' }}>{item.tech_audio}</div>
                                    </div>
                                )}
                                {item.tech_video && (
                                    <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '4px' }}>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase' }}>Video</div>
                                        <div style={{ fontSize: '0.9rem' }}>{item.tech_video}</div>
                                    </div>
                                )}
                                {item.tech_presenting && (
                                    <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '4px' }}>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase' }}>Presenting</div>
                                        <div style={{ fontSize: '0.9rem' }}>{item.tech_presenting}</div>
                                    </div>
                                )}
                                {item.tech_lighting && (
                                    <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '4px' }}>
                                        <div style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase' }}>Lighting</div>
                                        <div style={{ fontSize: '0.9rem' }}>{item.tech_lighting}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>


            </main>
            <style jsx>{`
                @media (max-width: 768px) {
                    .service-viewer-main {
                        padding: 1rem !important;
                    }
                    .service-viewer-container {
                        padding-bottom: 80px !important;
                    }
                }
            `}</style>
        </div>
    );
}
