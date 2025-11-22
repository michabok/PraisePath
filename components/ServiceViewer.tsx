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
        <div className="container" style={{ paddingTop: '2rem', paddingBottom: '5rem' }}>
            <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <div style={{ marginBottom: '1rem' }}>
                        <ServiceNavigation serviceId={serviceId} mode="view" />
                    </div>
                    <h1>{service.title}</h1>
                    <p style={{ fontSize: '1rem', opacity: 0.7, marginTop: '0.5rem' }}>
                        {(() => {
                            const dateTime = new Date(service.start_time);
                            const dateStr = dateTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                            const timeStr = dateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                            return `${dateStr} at ${timeStr}`;
                        })()}
                    </p>
                </div>
            </header>

            <div style={{ overflowX: 'auto' }}>
                <table style={{ minWidth: '1000px' }}>
                    <thead>
                        <tr>
                            <th style={{ width: '80px' }}>Time</th>
                            <th style={{ width: '80px' }}>Dur</th>
                            <th style={{ width: '300px' }}>Item</th>
                            <th>Audio</th>
                            <th>Video</th>
                            <th>Presenting</th>
                            <th>Lighting</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsWithTime.map((item) => (
                            <tr key={item.id}>
                                <td style={{ opacity: 0.7 }}>{item.calculatedTime}</td>
                                <td>
                                    {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                                </td>
                                <td>
                                    <div style={{ fontWeight: 'bold' }}>{item.title}</div>
                                    <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>{item.description}</div>
                                </td>
                                <td>{item.tech_audio}</td>
                                <td>{item.tech_video}</td>
                                <td>{item.tech_presenting}</td>
                                <td>{item.tech_lighting}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
