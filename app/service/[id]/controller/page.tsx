'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import ServiceNavigation from '@/components/ServiceNavigation';

interface Item {
    id: number;
    title: string;
    description: string;
    duration: number;
    type: string;
    tech_audio?: string;
    tech_video?: string;
    tech_presenting?: string;
    tech_lighting?: string;
}

interface Service {
    id: number;
    title: string;
    start_time: string;
    active_item_id?: number;
    started_at?: string;
}

export default function ControllerPage() {
    const params = useParams();
    const serviceId = params.id as string;
    const [service, setService] = useState<Service | null>(null);
    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [showTechInfo, setShowTechInfo] = useState(false);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 2000);
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => {
            clearInterval(interval);
            clearInterval(timer);
        };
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

    const handleControl = async (action: string, payload: any = {}) => {
        try {
            await fetch(`/api/services/${serviceId}/control`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action, ...payload })
            });
            fetchData(); // Immediate refresh
        } catch (error) {
            console.error('Control error', error);
        }
    };

    const triggerItem = (itemId: number) => {
        handleControl('start_item', { itemId });
    };

    const stopService = () => {
        if (confirm('Are you sure you want to stop the current item?')) {
            handleControl('stop_item');
        }
    };

    const adjustTime = (seconds: number) => {
        handleControl('update_time', { offset: seconds });
    };

    if (loading) return <div className="p-8 text-center">Loading...</div>;
    if (!service) return <div className="p-8 text-center">Service not found</div>;

    const activeItem = items.find(i => i.id === service.active_item_id);
    const activeIndex = items.findIndex(i => i.id === service.active_item_id);

    // Determine next item logic
    let nextItem: Item | null = null;
    if (activeIndex !== -1 && activeIndex < items.length - 1) {
        nextItem = items[activeIndex + 1];
    } else if (items.length > 0 && !activeItem) {
        nextItem = items[0];
    }

    // Timer calculation
    let timerDisplay = '00:00';
    let isOvertime = false;
    if (activeItem && service.started_at) {
        const start = new Date(service.started_at);
        const end = new Date(start.getTime() + activeItem.duration * 1000);
        const diff = (end.getTime() - currentTime.getTime()) / 1000;
        const absDiff = Math.abs(diff);
        const mins = Math.floor(absDiff / 60);
        const secs = Math.floor(absDiff % 60);
        const sign = diff < 0 ? '-' : '';
        timerDisplay = `${sign}${mins}:${secs.toString().padStart(2, '0')}`;
        isOvertime = diff < 0;
    }

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: 'var(--background)',
            color: 'var(--on-background)',
            display: 'flex',
            flexDirection: 'column'
        }}>
            {/* Header */}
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
                        <ServiceNavigation serviceId={serviceId} mode="controller" />
                    </div>
                    <h1 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{service.title}</h1>
                    <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>Controller</div>
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: '1.2rem' }}>
                    {currentTime.toLocaleTimeString()}
                </div>
            </header>

            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1rem', gap: '1rem', maxWidth: '1400px', margin: '0 auto', width: '100%' }} className="controller-main">

                {/* TOP SECTION: ACTIVE ITEM & TIMER (Primary Focus) */}
                <section style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr',
                    gap: '1rem'
                }}>
                    <div style={{
                        backgroundColor: 'var(--surface)',
                        borderRadius: '12px',
                        padding: '1.5rem',
                        border: activeItem ? `1px solid ${isOvertime ? 'var(--error)' : 'var(--primary)'}` : '1px solid var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start'
                        }} className="controller-active-item">
                            <div>
                                <h3 style={{ color: isOvertime ? 'var(--error)' : 'var(--primary)', textTransform: 'uppercase', fontSize: '0.8rem', letterSpacing: '1px', marginBottom: '0.5rem' }}>
                                    {activeItem ? 'Now Playing' : 'Status'}
                                </h3>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                                    {activeItem ? activeItem.title : 'No item active'}
                                </div>

                                {/* Description Display */}
                                {activeItem && activeItem.description && (
                                    <div style={{
                                        marginTop: '0.5rem',
                                        fontSize: '1rem',
                                        opacity: 0.8,
                                        maxWidth: '600px',
                                        whiteSpace: showTechInfo ? 'pre-wrap' : 'nowrap',
                                        overflow: showTechInfo ? 'visible' : 'hidden',
                                        textOverflow: showTechInfo ? 'clip' : 'ellipsis'
                                    }}>
                                        {activeItem.description}
                                    </div>
                                )}

                                {activeItem && (
                                    <button
                                        onClick={() => setShowTechInfo(!showTechInfo)}
                                        style={{
                                            marginTop: '0.5rem',
                                            background: 'none',
                                            border: 'none',
                                            color: 'var(--primary)',
                                            cursor: 'pointer',
                                            fontSize: '0.9rem',
                                            padding: 0,
                                            textDecoration: 'underline'
                                        }}
                                    >
                                        {showTechInfo ? 'Hide More Info' : 'Show More Info'}
                                    </button>
                                )}
                                {/* Tech Info Panel */}
                                {activeItem && showTechInfo && (
                                    <div style={{
                                        marginTop: '1rem',
                                        padding: '1rem',
                                        backgroundColor: 'rgba(0,0,0,0.2)',
                                        borderRadius: '8px',
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                        gap: '1rem'
                                    }}>
                                        {activeItem.tech_audio && (
                                            <div>
                                                <div style={{ fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase' }}>Audio</div>
                                                <div>{activeItem.tech_audio}</div>
                                            </div>
                                        )}
                                        {activeItem.tech_video && (
                                            <div>
                                                <div style={{ fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase' }}>Video</div>
                                                <div>{activeItem.tech_video}</div>
                                            </div>
                                        )}
                                        {activeItem.tech_presenting && (
                                            <div>
                                                <div style={{ fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase' }}>Presenting</div>
                                                <div>{activeItem.tech_presenting}</div>
                                            </div>
                                        )}
                                        {activeItem.tech_lighting && (
                                            <div>
                                                <div style={{ fontSize: '0.75rem', opacity: 0.7, textTransform: 'uppercase' }}>Lighting</div>
                                                <div>{activeItem.tech_lighting}</div>
                                            </div>
                                        )}
                                        {!activeItem.tech_audio && !activeItem.tech_video && !activeItem.tech_presenting && !activeItem.tech_lighting && (
                                            <div style={{ opacity: 0.5, fontStyle: 'italic' }}>No technical notes for this item.</div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {activeItem && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }} className="controller-timer-controls">
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{
                                            fontSize: '3rem',
                                            fontFamily: 'monospace',
                                            fontWeight: 'bold',
                                            color: isOvertime ? 'var(--error)' : 'var(--on-background)',
                                            lineHeight: 1
                                        }}>
                                            {timerDisplay}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }} className="timer-buttons">
                                        <button
                                            onClick={() => adjustTime(60)}
                                            className="btn"
                                            style={{
                                                backgroundColor: 'var(--surface)',
                                                color: 'var(--primary)',
                                                fontSize: '1.2rem',
                                                padding: '0.75rem 1.5rem',
                                                fontWeight: 'bold',
                                                border: '2px solid var(--primary)'
                                            }}
                                        >
                                            +1m
                                        </button>
                                        <button
                                            onClick={() => adjustTime(-60)}
                                            className="btn"
                                            style={{
                                                backgroundColor: 'var(--surface)',
                                                color: 'var(--primary)',
                                                fontSize: '1.2rem',
                                                padding: '0.75rem 1.5rem',
                                                fontWeight: 'bold',
                                                border: '2px solid var(--primary)'
                                            }}
                                        >
                                            -1m
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>


                    </div>
                </section>

                {/* MIDDLE SECTION: NEXT ITEM TRIGGER (Secondary Focus) */}
                <section style={{ flex: '0 0 auto' }}>
                    {nextItem ? (
                        <button
                            onClick={() => triggerItem(nextItem.id)}
                            style={{
                                width: '100%',
                                padding: '2rem',
                                backgroundColor: 'var(--secondary)',
                                color: '#000',
                                border: 'none',
                                borderRadius: '12px',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.5rem',
                                boxShadow: '0 4px 20px rgba(3, 218, 198, 0.3)',
                                transition: 'transform 0.1s'
                            }}
                            className="hover-scale"
                        >
                            <span style={{ fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold' }}>Trigger Next Item</span>
                            <span style={{ fontSize: '2.5rem', fontWeight: 'bold', textAlign: 'center' }}>{nextItem.title}</span>
                            <span style={{ fontSize: '1rem', opacity: 0.8 }}>
                                Duration: {Math.floor(nextItem.duration / 60)}:{(nextItem.duration % 60).toString().padStart(2, '0')}
                            </span>
                        </button>
                    ) : (
                        <div style={{
                            padding: '2rem',
                            backgroundColor: 'var(--surface)',
                            borderRadius: '12px',
                            textAlign: 'center',
                            opacity: 0.5,
                            border: '1px dashed var(--border)'
                        }}>
                            End of Service
                        </div>
                    )}
                </section>

                {/* BOTTOM SECTION: ITEM LIST */}
                <section style={{ flex: 1, overflowY: 'auto', backgroundColor: 'var(--surface)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ padding: '1rem', borderBottom: '1px solid var(--border)', fontWeight: 'bold', opacity: 0.7 }}>Run Sheet</div>
                    <div>
                        {items.map((item, index) => {
                            const isActive = item.id === service.active_item_id;
                            const isNext = nextItem?.id === item.id;

                            return (
                                <div
                                    key={item.id}
                                    style={{
                                        padding: '1rem',
                                        borderBottom: '1px solid var(--border)',
                                        backgroundColor: isActive ? 'rgba(187, 134, 252, 0.1)' : 'transparent',
                                        borderLeft: isActive ? '4px solid var(--primary)' : (isNext ? '4px solid var(--secondary)' : '4px solid transparent'),
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <span style={{ fontFamily: 'monospace', opacity: 0.5 }}>{(index + 1).toString().padStart(2, '0')}</span>
                                        <span style={{ fontWeight: isActive ? 'bold' : 'normal' }}>{item.title}</span>
                                        {isNext && <span style={{ fontSize: '0.7rem', backgroundColor: 'var(--secondary)', color: 'black', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>NEXT</span>}
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <span style={{ opacity: 0.5, fontSize: '0.9rem' }}>
                                            {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                                        </span>
                                        {!isActive && (
                                            <button
                                                onClick={() => triggerItem(item.id)}
                                                className="btn"
                                                style={{
                                                    backgroundColor: 'transparent',
                                                    border: '1px solid var(--primary)',
                                                    color: 'var(--primary)',
                                                    fontSize: '0.8rem',
                                                    padding: '0.25rem 0.75rem',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                Trigger
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
                <style jsx>{`
                    @media (max-width: 870px) {
                        .controller-main {
                            padding-bottom: 80px !important; /* Space for bottom nav */
                        }
                        .controller-active-item {
                            flex-direction: column;
                            gap: 1rem;
                        }
                        .controller-timer-controls {
                            width: 100%;
                            justify-content: space-between;
                            margin-top: 1rem;
                            border-top: 1px solid var(--border);
                            padding-top: 1rem;
                        }
                        .timer-buttons {
                            flex-direction: column !important;
                            gap: 0.5rem;
                        }
                    }
                `}</style>
            </main>
        </div>
    );
}
