'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ServiceNavigation from './ServiceNavigation';

interface Item {
    id: number;
    title: string;
    description: string;
    duration: number;
    tech_audio: string;
    tech_video: string;
    tech_presenting: string;
    tech_lighting: string;
    calculatedTime?: Date;
    endTime?: Date;
}

interface Service {
    id: number;
    title: string;
    start_time: string;
    active_item_id?: number;
    started_at?: string;
}

interface VisibleColumns {
    audio: boolean;
    video: boolean;
    presenting: boolean;
    lighting: boolean;
}

export default function LiveDashboard({ serviceId }: { serviceId: string }) {
    const [service, setService] = useState<Service | null>(null);
    const [items, setItems] = useState<Item[]>([]);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [loading, setLoading] = useState(true);
    const [showSettings, setShowSettings] = useState(false);
    const [showSidebar, setShowSidebar] = useState(true);
    const [showNextItem, setShowNextItem] = useState(true);
    const [currentItemHeight, setCurrentItemHeight] = useState(60); // Percentage
    const [isDragging, setIsDragging] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState<VisibleColumns>({
        audio: true,
        video: true,
        presenting: true,
        lighting: true
    });

    // Load settings from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem('praisepath-live-columns');
        if (saved) {
            try {
                setVisibleColumns(JSON.parse(saved));
            } catch (e) {
                console.error('Failed to load settings', e);
            }
        }
    }, []);

    // Save settings to localStorage when they change
    useEffect(() => {
        localStorage.setItem('praisepath-live-columns', JSON.stringify(visibleColumns));
    }, [visibleColumns]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 1000); // Poll faster for live updates
        const timer = setInterval(() => setCurrentTime(new Date()), 200); // Smooth timer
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

    // Calculate schedule
    const getSchedule = () => {
        if (!service) return [];
        return items; // Just return items, we rely on active_item_id now
    };

    const schedule = getSchedule();

    // Find current and next item
    let currentItem: Item | undefined;
    let nextItem: Item | undefined;

    if (service?.active_item_id) {
        currentItem = items.find(i => i.id === service.active_item_id);
        if (currentItem && service.started_at) {
            // Calculate times based on when it was started
            const start = new Date(service.started_at);
            const end = new Date(start.getTime() + currentItem.duration * 1000);
            currentItem = { ...currentItem, calculatedTime: start, endTime: end };

            // Next item is the one after current in the list
            const currentIndex = items.findIndex(i => i.id === service.active_item_id);
            if (currentIndex !== -1 && currentIndex < items.length - 1) {
                nextItem = items[currentIndex + 1];
            }
        }
    } else {
        // Fallback or "Waiting" state
        // If nothing is active, maybe show the first item as "Next"
        if (items.length > 0) {
            nextItem = items[0];
        }
    }

    // Timer logic
    let timerDisplay = '00:00';
    let timerColor = 'var(--on-background)';
    let timerLabel = '';

    if (currentItem && currentItem.endTime) {
        const diff = (currentItem.endTime.getTime() - currentTime.getTime()) / 1000;
        const absDiff = Math.abs(diff);
        const mins = Math.floor(absDiff / 60);
        const secs = Math.floor(absDiff % 60);

        const sign = diff < 0 ? '-' : '';
        timerDisplay = `${sign}${mins}:${secs.toString().padStart(2, '0')}`;

        timerLabel = diff < 0 ? 'Overtime' : 'Remaining';

        if (diff < 0) {
            timerColor = 'var(--error)'; // Red if overtime
        } else if (diff < 60) {
            timerColor = 'var(--warning)'; // Orange/Yellow if < 1 min
        }
    } else if (nextItem) {
        timerLabel = 'Ready';
        timerDisplay = '--:--';
    }

    const resetSettings = () => {
        setVisibleColumns({
            audio: true,
            video: true,
            presenting: true,
            lighting: true
        });
    };

    // Handle dragging to resize sections
    const handleMouseDown = () => {
        setIsDragging(true);
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;

        const mainContent = document.querySelector('main');
        if (!mainContent) return;

        const rect = mainContent.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const percentage = (y / rect.height) * 100;

        // Constrain between 20% and 80%
        const constrainedPercentage = Math.max(20, Math.min(80, percentage));
        setCurrentItemHeight(constrainedPercentage);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Add/remove mouse event listeners for dragging
    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove as any);
            window.addEventListener('mouseup', handleMouseUp);
        } else {
            window.removeEventListener('mousemove', handleMouseMove as any);
            window.removeEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove as any);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    const renderTechnicalInfo = (item: Item | undefined) => {
        if (!item) return null;

        const techFields = [
            { key: 'audio', label: 'Audio', value: item.tech_audio, visible: visibleColumns.audio },
            { key: 'video', label: 'Video', value: item.tech_video, visible: visibleColumns.video },
            { key: 'presenting', label: 'Presenting', value: item.tech_presenting, visible: visibleColumns.presenting },
            { key: 'lighting', label: 'Lighting', value: item.tech_lighting, visible: visibleColumns.lighting }
        ].filter(f => f.visible && f.value);

        if (techFields.length === 0) return null;

        return (
            <div style={{
                marginTop: '2rem',
                display: 'flex',
                gap: '1rem',
                width: '100%',
                justifyContent: 'space-between',
                alignItems: 'flex-start' // Ensure items align at the top
            }}>
                {techFields.map(field => (
                    <div key={field.key} style={{
                        flex: 1,
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        padding: '0.5rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        minWidth: 0 // Allows flex items to shrink below content size if needed
                    }}>
                        <div style={{ fontSize: '0.75rem', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '1px', wordWrap: 'break-word' }}>
                            {field.label}
                        </div>
                        <div style={{ fontSize: '1rem', marginTop: '0.25rem', wordWrap: 'break-word' }}>
                            {field.value}
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    if (loading) return <div className="container">Loading...</div>;
    if (!service) return <div className="container">Service not found</div>;

    return (
        <div style={{
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            padding: '2rem',
            backgroundColor: 'black'
        }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem', alignItems: 'center' }}>
                <div>
                    <div style={{ marginBottom: '1rem' }}>
                        <ServiceNavigation serviceId={serviceId} mode="live" />
                    </div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{service.title}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ fontSize: '1.5rem' }}>{currentTime.toLocaleTimeString()}</div>
                    <button
                        onClick={() => setShowNextItem(!showNextItem)}
                        style={{
                            background: showNextItem ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '8px',
                            padding: '0.5rem 1rem',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '1.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}
                        title="Toggle next item"
                    >
                        {showNextItem ? '⬇️' : '⬆️'}
                    </button>
                    <button
                        onClick={() => setShowSidebar(!showSidebar)}
                        style={{
                            background: showSidebar ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '8px',
                            padding: '0.5rem 1rem',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '1.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}
                        title="Toggle upcoming items"
                    >
                        📋
                    </button>
                    <button
                        onClick={() => setShowSettings(!showSettings)}
                        style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '8px',
                            padding: '0.5rem 1rem',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '1.5rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                        }}
                        title="Display settings"
                    >
                        ⚙️
                    </button>
                </div>
            </header>

            <main style={{ flex: 1, display: 'flex', gap: '2rem', overflow: 'hidden' }}>
                {/* Main content area */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>
                    {/* Current Item - Dynamic height */}
                    <section style={{
                        flex: showNextItem ? `0 0 ${currentItemHeight}%` : '1 1 auto',
                        backgroundColor: '#1e1e1e',
                        borderRadius: '16px',
                        padding: '2rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                        alignItems: 'center',
                        border: '2px solid var(--primary)',
                        overflow: 'auto'
                    }}>
                        <h2 style={{ color: 'var(--primary)', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '1.2rem' }}>Current Item</h2>
                        {currentItem ? (
                            <>
                                <div style={{ fontSize: '4rem', fontWeight: 'bold', textAlign: 'center', lineHeight: 1.2, wordWrap: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}>{currentItem.title}</div>
                                <div style={{ fontSize: '2rem', opacity: 0.7, marginTop: '1rem', textAlign: 'center', wordWrap: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}>{currentItem.description}</div>
                                <div style={{ marginTop: '3rem', fontSize: '6rem', fontWeight: 'bold', fontFamily: 'monospace', color: timerColor }}>
                                    {timerDisplay}
                                </div>
                                <div style={{ opacity: 0.5, fontSize: '1.2rem' }}>{timerLabel}</div>
                                {renderTechnicalInfo(currentItem)}
                            </>
                        ) : (
                            <div style={{ fontSize: '2rem', opacity: 0.5 }}>No item in progress</div>
                        )}
                    </section>

                    {/* Draggable divider */}
                    {showNextItem && (
                        <div
                            onMouseDown={handleMouseDown}
                            style={{
                                height: '8px',
                                cursor: 'ns-resize',
                                backgroundColor: isDragging ? 'var(--primary)' : 'rgba(255, 255, 255, 0.1)',
                                transition: isDragging ? 'none' : 'background-color 0.2s',
                                position: 'relative',
                                zIndex: 10,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <div style={{
                                width: '40px',
                                height: '4px',
                                borderRadius: '2px',
                                backgroundColor: 'rgba(255, 255, 255, 0.3)'
                            }} />
                        </div>
                    )}

                    {/* Next Item - Dynamic height */}
                    {showNextItem && (
                        <section style={{
                            flex: `0 0 calc(${100 - currentItemHeight}% - 8px)`,
                            backgroundColor: '#121212',
                            borderRadius: '16px',
                            padding: '1.5rem',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'flex-start',
                            alignItems: 'center',
                            border: '1px solid #333',
                            overflow: 'auto'
                        }}>
                            <h2 style={{ color: 'var(--secondary)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '1rem' }}>Next Item</h2>
                            {nextItem ? (
                                <>
                                    <div style={{ fontSize: '2.5rem', fontWeight: 'bold', textAlign: 'center', lineHeight: 1.2, wordWrap: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}>{nextItem.title}</div>
                                    <div style={{ fontSize: '1.25rem', opacity: 0.7, marginTop: '0.75rem', textAlign: 'center', wordWrap: 'break-word', overflowWrap: 'break-word', maxWidth: '100%' }}>{nextItem.description}</div>
                                    <div style={{ marginTop: '1.5rem', fontSize: '1.25rem', opacity: 0.5 }}>
                                        Duration: {Math.floor(nextItem.duration / 60)}:{(nextItem.duration % 60).toString().padStart(2, '0')}
                                    </div>
                                    {renderTechnicalInfo(nextItem)}
                                </>
                            ) : (
                                <div style={{ fontSize: '1.5rem', opacity: 0.5 }}>End of Service</div>
                            )}
                        </section>
                    )}
                </div>

                {/* Right Sidebar - Upcoming Items */}
                {showSidebar && (
                    <aside style={{
                        width: '350px',
                        backgroundColor: '#1a1a1a',
                        borderRadius: '16px',
                        padding: '1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        overflow: 'hidden'
                    }}>
                        <h2 style={{
                            color: 'var(--primary)',
                            marginBottom: '1.5rem',
                            textTransform: 'uppercase',
                            letterSpacing: '2px',
                            fontSize: '1rem',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                            paddingBottom: '0.75rem'
                        }}>
                            Upcoming Items
                        </h2>
                        <div style={{
                            flex: 1,
                            overflowY: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.75rem'
                        }}>
                            {(() => {
                                // Calculate upcoming items with their start times
                                const upcomingItems: Array<Item & { calculatedStartTime: Date }> = [];
                                let accumulatedTime = service?.started_at ? new Date(service.started_at) : new Date(service.start_time);

                                // Find the index of the current item
                                const currentIndex = service?.active_item_id
                                    ? items.findIndex(i => i.id === service.active_item_id)
                                    : -1;

                                // Start from the item after current (or from the beginning if no current item)
                                const startIndex = currentIndex >= 0 ? currentIndex + 1 : 0;

                                // If there's a current item, start time calculation from its end
                                if (currentIndex >= 0 && service?.started_at) {
                                    const current = items[currentIndex];
                                    accumulatedTime = new Date(new Date(service.started_at).getTime() + current.duration * 1000);
                                }

                                for (let i = startIndex; i < items.length; i++) {
                                    const item = items[i];
                                    upcomingItems.push({
                                        ...item,
                                        calculatedStartTime: new Date(accumulatedTime)
                                    });
                                    accumulatedTime = new Date(accumulatedTime.getTime() + item.duration * 1000);
                                }

                                if (upcomingItems.length === 0) {
                                    return (
                                        <div style={{
                                            opacity: 0.5,
                                            textAlign: 'center',
                                            padding: '2rem 0',
                                            fontSize: '0.9rem'
                                        }}>
                                            No upcoming items
                                        </div>
                                    );
                                }

                                return upcomingItems.map((item, index) => (
                                    <div
                                        key={item.id}
                                        style={{
                                            backgroundColor: 'rgba(255, 255, 255, 0.03)',
                                            borderRadius: '8px',
                                            padding: '0.75rem',
                                            border: '1px solid rgba(255, 255, 255, 0.05)',
                                            transition: 'all 0.2s ease',
                                            cursor: 'default'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                                            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                                            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
                                        }}
                                    >
                                        <div style={{
                                            fontSize: '0.75rem',
                                            opacity: 0.5,
                                            marginBottom: '0.25rem',
                                            fontFamily: 'monospace'
                                        }}>
                                            {item.calculatedStartTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                        <div style={{
                                            fontSize: '0.95rem',
                                            fontWeight: '500',
                                            lineHeight: 1.3,
                                            marginBottom: '0.25rem'
                                        }}>
                                            {item.title}
                                        </div>
                                        <div style={{
                                            fontSize: '0.75rem',
                                            opacity: 0.6,
                                            fontFamily: 'monospace'
                                        }}>
                                            {Math.floor(item.duration / 60)}:{(item.duration % 60).toString().padStart(2, '0')}
                                        </div>
                                    </div>
                                ));
                            })()}
                        </div>
                    </aside>
                )}
            </main>

            {/* Settings Panel */}
            {showSettings && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    backdropFilter: 'blur(10px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }} onClick={() => setShowSettings(false)}>
                    <div style={{
                        backgroundColor: '#1e1e1e',
                        borderRadius: '16px',
                        padding: '2rem',
                        border: '2px solid var(--primary)',
                        minWidth: '400px',
                        maxWidth: '90vw'
                    }} onClick={(e) => e.stopPropagation()}>
                        <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Display Settings</h2>
                        <div style={{ marginBottom: '1.5rem' }}>
                            <p style={{ opacity: 0.7, marginBottom: '1rem' }}>Select which technical columns to display:</p>
                            {[
                                { key: 'audio' as const, label: 'Audio' },
                                { key: 'video' as const, label: 'Video' },
                                { key: 'presenting' as const, label: 'Presenting' },
                                { key: 'lighting' as const, label: 'Lighting' }
                            ].map(({ key, label }) => (
                                <label key={key} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.75rem',
                                    padding: '0.75rem',
                                    cursor: 'pointer',
                                    borderRadius: '8px',
                                    marginBottom: '0.5rem',
                                    backgroundColor: visibleColumns[key] ? 'rgba(255, 255, 255, 0.05)' : 'transparent'
                                }}>
                                    <input
                                        type="checkbox"
                                        checked={visibleColumns[key]}
                                        onChange={(e) => setVisibleColumns(prev => ({ ...prev, [key]: e.target.checked }))}
                                        style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                                    />
                                    <span style={{ fontSize: '1.1rem' }}>{label}</span>
                                </label>
                            ))}
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={resetSettings}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    backgroundColor: 'transparent',
                                    color: 'white',
                                    cursor: 'pointer',
                                    fontSize: '1rem'
                                }}
                            >
                                Reset to Defaults
                            </button>
                            <button
                                onClick={() => setShowSettings(false)}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    borderRadius: '8px',
                                    border: 'none',
                                    backgroundColor: 'var(--primary)',
                                    color: 'black',
                                    cursor: 'pointer',
                                    fontSize: '1rem',
                                    fontWeight: 'bold'
                                }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
