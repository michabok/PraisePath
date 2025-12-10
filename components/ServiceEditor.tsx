'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import ServiceNavigation from './ServiceNavigation';

interface Item {
    id: number;
    service_id: number;
    title: string;
    description: string;
    duration: number; // seconds
    type: string;
    order_index: number;
    tech_audio: string;
    tech_video: string;
    tech_presenting: string;
    tech_lighting: string;
}

interface Service {
    id: number;
    title: string;
    start_time: string;
}

export default function ServiceEditor({ serviceId }: { serviceId: string }) {
    const [service, setService] = useState<Service | null>(null);
    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [hasUnsavedServiceChanges, setHasUnsavedServiceChanges] = useState(false);
    const [editedService, setEditedService] = useState<Service | null>(null);

    // New state for local management
    const [deletedItemIds, setDeletedItemIds] = useState<number[]>([]);
    const [history, setHistory] = useState<{ items: Item[], deletedItemIds: number[] }[]>([]);
    const [redoStack, setRedoStack] = useState<{ items: Item[], deletedItemIds: number[] }[]>([]);
    const tempIdCounter = useRef(-1);

    // Initial Load Only
    useEffect(() => {
        fetchData();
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
                setEditedService(serviceData);
                setItems(itemsData);
                setDeletedItemIds([]);
                setHistory([]);
                setRedoStack([]);
                setHasUnsavedChanges(false);
                setHasUnsavedServiceChanges(false);
                tempIdCounter.current = -1;
            }
        } catch (error) {
            console.error('Error fetching data', error);
        } finally {
            setLoading(false);
        }
    };

    const addToHistory = (newItems: Item[], newDeletedIds: number[]) => {
        setHistory(prev => {
            const newHistory = [...prev, { items: [...items], deletedItemIds: [...deletedItemIds] }];
            // Limit history to 10 items
            return newHistory.slice(-10);
        });
        setRedoStack([]); // Clear redo stack on new action
        setItems(newItems);
        setDeletedItemIds(newDeletedIds);
        setHasUnsavedChanges(true);
    };

    const handleUndo = () => {
        if (history.length === 0) return;
        const lastState = history[history.length - 1];

        // Push current state to redo stack
        setRedoStack(prev => [...prev, { items: [...items], deletedItemIds: [...deletedItemIds] }]);

        setItems(lastState.items);
        setDeletedItemIds(lastState.deletedItemIds);
        setHistory(prev => prev.slice(0, -1));
    };

    const handleRedo = () => {
        if (redoStack.length === 0) return;
        const nextState = redoStack[redoStack.length - 1];

        // Push current state to history
        setHistory(prev => [...prev, { items: [...items], deletedItemIds: [...deletedItemIds] }]);

        setItems(nextState.items);
        setDeletedItemIds(nextState.deletedItemIds);
        setRedoStack(prev => prev.slice(0, -1));
    };

    const handleAddItem = async () => {
        const newItem: Item = {
            id: tempIdCounter.current--,
            service_id: parseInt(serviceId),
            title: 'New Item',
            description: '',
            duration: 300, // 5 mins
            type: 'normal',
            order_index: items.length,
            tech_audio: '',
            tech_video: '',
            tech_presenting: '',
            tech_lighting: ''
        };

        addToHistory([...items, newItem], deletedItemIds);
    };

    const handleUpdateItemLocal = (id: number, updates: Partial<Item>) => {
        // For text updates, we don't push to history on every keystroke to avoid spamming undo.
        // We just update state.
        setItems(items.map(i => i.id === id ? { ...i, ...updates } : i));
        if (!hasUnsavedChanges) setHasUnsavedChanges(true);
    };

    const handleUpdateService = (updates: Partial<Service>) => {
        if (editedService) {
            setEditedService({ ...editedService, ...updates });
            if (!hasUnsavedServiceChanges) setHasUnsavedServiceChanges(true);
        }
    };

    const handleSaveChanges = async () => {
        setIsSaving(true);
        try {
            // 1. Update service metadata if changed
            if (hasUnsavedServiceChanges && editedService) {
                await fetch(`/api/services/${serviceId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        title: editedService.title,
                        start_time: editedService.start_time
                    }),
                });
            }

            // 2. Delete items
            if (deletedItemIds.length > 0) {
                await Promise.all(deletedItemIds.map(id =>
                    fetch(`/api/items/${id}`, { method: 'DELETE' })
                ));
            }

            // 3. Create new items (negative IDs) and Update existing items (positive IDs)
            // We need to handle reordering. The easiest way is to save everything with their current order_index.
            // However, for new items, we need to POST them. For existing, PUT.

            // Let's re-assign order_index based on current array order to be safe
            const itemsToSave = items.map((item, index) => ({
                ...item,
                order_index: index
            }));

            await Promise.all(itemsToSave.map(async (item) => {
                if (item.id < 0) {
                    // Create new
                    // Remove id so DB assigns it (or backend ignores it)
                    const { id, ...itemData } = item;
                    await fetch(`/api/services/${serviceId}/items`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(itemData),
                    });
                } else {
                    // Update existing
                    await fetch(`/api/items/${item.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(item),
                    });
                }
            }));

            setHasUnsavedChanges(false);
            setHasUnsavedServiceChanges(false);
            // Refetch to get real IDs for new items and clean state
            await fetchData();
        } catch (error) {
            console.error('Error saving changes', error);
            alert('Failed to save changes');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteItem = async (id: number) => {
        const newItems = items.filter(i => i.id !== id);
        let newDeletedIds = deletedItemIds;
        if (id > 0) {
            newDeletedIds = [...deletedItemIds, id];
        }
        addToHistory(newItems, newDeletedIds);
    };

    const handleMove = async (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === items.length - 1) return;

        const newItems = [...items];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;

        // Swap in array
        [newItems[index], newItems[targetIndex]] = [newItems[targetIndex], newItems[index]];

        addToHistory(newItems, deletedItemIds);
    };

    // Time Calculation
    const calculateTimes = () => {
        if (!editedService) return [];
        // Parse the datetime string (YYYY-MM-DDTHH:mm)
        let currentTime = new Date(editedService.start_time);

        return items.map(item => {
            const timeStr = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            currentTime.setSeconds(currentTime.getSeconds() + item.duration);
            return { ...item, calculatedTime: timeStr };
        });
    };

    const itemsWithTime = calculateTimes();

    if (loading) return <div className="container">Loading...</div>;
    if (!service || !editedService) return <div className="container">Service not found</div>;

    // Extract date and time from editedService.start_time (YYYY-MM-DDTHH:mm)
    const dateTimeParts = editedService.start_time.split('T');
    const serviceDate = dateTimeParts[0] || '';
    const serviceTime = dateTimeParts[1] || '';

    return (
        <div style={{
            minHeight: '100vh',
            backgroundColor: 'var(--background)',
            color: 'var(--on-background)',
            display: 'flex',
            flexDirection: 'column'
        }} className="service-editor-container">
            <header className="service-editor-top-bar" style={{
                padding: '1rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: 'var(--surface)'
            }}>
                <div style={{ flex: 1, width: '100%' }}>
                    <div style={{ marginBottom: '1rem' }}>
                        <ServiceNavigation serviceId={serviceId} mode="edit" />
                    </div>

                    {/* Editable Service Details */}
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }} className="service-editor-header">
                        <div style={{ flex: '1 1 300px' }} className="header-input-group">
                            <label style={{ display: 'block', fontSize: '0.85rem', opacity: 0.7, marginBottom: '0.25rem' }}>Service Title</label>
                            <input
                                type="text"
                                className="input"
                                style={{ width: '100%', fontSize: '1.5rem', fontWeight: 'bold' }}
                                value={editedService.title}
                                onChange={(e) => handleUpdateService({ title: e.target.value })}
                            />
                        </div>
                        <div style={{ flex: '0 1 180px' }} className="header-input-group">
                            <label style={{ display: 'block', fontSize: '0.85rem', opacity: 0.7, marginBottom: '0.25rem' }}>Date</label>
                            <input
                                type="date"
                                className="input"
                                style={{ width: '100%' }}
                                value={serviceDate}
                                onChange={(e) => handleUpdateService({ start_time: `${e.target.value}T${serviceTime}` })}
                            />
                        </div>
                        <div style={{ flex: '0 1 120px' }} className="header-input-group">
                            <label style={{ display: 'block', fontSize: '0.85rem', opacity: 0.7, marginBottom: '0.25rem' }}>Start Time</label>
                            <input
                                type="time"
                                className="input"
                                style={{ width: '100%' }}
                                value={serviceTime}
                                onChange={(e) => handleUpdateService({ start_time: `${serviceDate}T${e.target.value}` })}
                            />
                        </div>
                    </div>
                </div>

                <div className="editor-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'flex-end', marginLeft: '2rem' }}>
                    {(hasUnsavedChanges || hasUnsavedServiceChanges) && <span style={{ color: 'var(--warning)', fontWeight: 'bold' }}>Unsaved Changes</span>}
                    <button
                        onClick={handleUndo}
                        className="btn"
                        style={{ backgroundColor: '#757575', color: 'white', position: 'relative', cursor: history.length === 0 ? 'not-allowed' : 'pointer' }}
                        disabled={history.length === 0}
                    >
                        Undo
                        {history.length > 0 && (
                            <span style={{
                                marginLeft: '0.5rem',
                                backgroundColor: 'rgba(0,0,0,0.3)',
                                padding: '0.1rem 0.4rem',
                                borderRadius: '10px',
                                fontSize: '0.85em'
                            }}>
                                {history.length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={handleRedo}
                        className="btn"
                        style={{ backgroundColor: '#757575', color: 'white', position: 'relative', cursor: redoStack.length === 0 ? 'not-allowed' : 'pointer' }}
                        disabled={redoStack.length === 0}
                    >
                        Redo
                        {redoStack.length > 0 && (
                            <span style={{
                                marginLeft: '0.5rem',
                                backgroundColor: 'rgba(0,0,0,0.3)',
                                padding: '0.1rem 0.4rem',
                                borderRadius: '10px',
                                fontSize: '0.85em'
                            }}>
                                {redoStack.length}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={handleSaveChanges}
                        className="btn"
                        style={{ backgroundColor: 'var(--primary)', color: 'white' }}
                        disabled={isSaving || (!hasUnsavedChanges && !hasUnsavedServiceChanges)}
                    >
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </header>

            <main style={{ flex: 1, padding: '1rem', overflowX: 'auto' }} className="service-editor-main">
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
                            <th style={{ padding: '1rem', width: '100px' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {itemsWithTime.map((item, index) => (
                            <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <td style={{ padding: '1rem', opacity: 0.7 }}>{item.calculatedTime}</td>
                                <td style={{ padding: '1rem' }}>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ width: '60px', textAlign: 'center' }}
                                        value={Math.floor(item.duration / 60) + ':' + (item.duration % 60).toString().padStart(2, '0')}
                                        onChange={(e) => {
                                            const parts = e.target.value.split(':');
                                            if (parts.length === 2) {
                                                const mins = parseInt(parts[0]) || 0;
                                                const secs = parseInt(parts[1]) || 0;
                                                handleUpdateItemLocal(item.id, { duration: mins * 60 + secs });
                                            }
                                        }}
                                    />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ width: '100%', fontWeight: 'bold', marginBottom: '0.25rem' }}
                                        value={item.title}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { title: e.target.value })}
                                    />
                                    <textarea
                                        className="input"
                                        style={{ width: '100%', fontSize: '0.85rem', opacity: 0.8, minHeight: '60px', resize: 'vertical' }}
                                        value={item.description || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { description: e.target.value })}
                                        placeholder="Description..."
                                    />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <textarea
                                        className="input"
                                        style={{ width: '100%', resize: 'vertical', minHeight: '40px' }}
                                        value={item.tech_audio || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_audio: e.target.value })}
                                    />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <textarea
                                        className="input"
                                        style={{ width: '100%', resize: 'vertical', minHeight: '40px' }}
                                        value={item.tech_video || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_video: e.target.value })}
                                    />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <textarea
                                        className="input"
                                        style={{ width: '100%', resize: 'vertical', minHeight: '40px' }}
                                        value={item.tech_presenting || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_presenting: e.target.value })}
                                    />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <textarea
                                        className="input"
                                        style={{ width: '100%', resize: 'vertical', minHeight: '40px' }}
                                        value={item.tech_lighting || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_lighting: e.target.value })}
                                    />
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        <button onClick={() => handleMove(index, 'up')} disabled={index === 0} className="btn" style={{ padding: '0.25rem', fontSize: '0.8rem' }}>▲</button>
                                        <button onClick={() => handleMove(index, 'down')} disabled={index === items.length - 1} className="btn" style={{ padding: '0.25rem', fontSize: '0.8rem' }}>▼</button>
                                        <button onClick={() => handleDeleteItem(item.id)} className="btn" style={{ padding: '0.25rem', fontSize: '0.8rem', backgroundColor: 'var(--error)', color: 'white', marginTop: '0.5rem' }}>✕</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Mobile Card Editor */}
                <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '80px' }}>
                    {itemsWithTime.map((item, index) => (
                        <div key={item.id} style={{
                            backgroundColor: 'var(--surface)',
                            borderRadius: '8px',
                            padding: '1rem',
                            border: '1px solid var(--border)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ opacity: 0.7, fontWeight: 'bold' }}>{item.calculatedTime}</span>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ width: '60px', textAlign: 'center', padding: '0.25rem' }}
                                        value={Math.floor(item.duration / 60) + ':' + (item.duration % 60).toString().padStart(2, '0')}
                                        onChange={(e) => {
                                            const parts = e.target.value.split(':');
                                            if (parts.length === 2) {
                                                const mins = parseInt(parts[0]) || 0;
                                                const secs = parseInt(parts[1]) || 0;
                                                handleUpdateItemLocal(item.id, { duration: mins * 60 + secs });
                                            }
                                        }}
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                    <button onClick={() => handleMove(index, 'up')} disabled={index === 0} className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>▲</button>
                                    <button onClick={() => handleMove(index, 'down')} disabled={index === items.length - 1} className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>▼</button>
                                    <button onClick={() => handleDeleteItem(item.id)} className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', backgroundColor: 'var(--error)', color: 'white' }}>✕</button>
                                </div>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <input
                                    type="text"
                                    className="input"
                                    style={{ width: '100%', fontWeight: 'bold', marginBottom: '0.5rem', fontSize: '1.1rem' }}
                                    value={item.title}
                                    onChange={(e) => handleUpdateItemLocal(item.id, { title: e.target.value })}
                                    placeholder="Item Title"
                                />
                                <textarea
                                    className="input"
                                    style={{ width: '100%', fontSize: '0.9rem', opacity: 0.8, minHeight: '80px', resize: 'vertical' }}
                                    value={item.description || ''}
                                    onChange={(e) => handleUpdateItemLocal(item.id, { description: e.target.value })}
                                    placeholder="Description..."
                                />
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', width: '70px' }}>Audio</span>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ flex: 1 }}
                                        value={item.tech_audio || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_audio: e.target.value })}
                                        placeholder="Audio notes..."
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', width: '70px' }}>Video</span>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ flex: 1 }}
                                        value={item.tech_video || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_video: e.target.value })}
                                        placeholder="Video notes..."
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', width: '70px' }}>Presenting</span>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ flex: 1 }}
                                        value={item.tech_presenting || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_presenting: e.target.value })}
                                        placeholder="Presenting notes..."
                                    />
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.7rem', opacity: 0.5, textTransform: 'uppercase', width: '70px' }}>Lighting</span>
                                    <input
                                        type="text"
                                        className="input"
                                        style={{ flex: 1 }}
                                        value={item.tech_lighting || ''}
                                        onChange={(e) => handleUpdateItemLocal(item.id, { tech_lighting: e.target.value })}
                                        placeholder="Lighting notes..."
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>



                <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                    <button onClick={handleAddItem} className="btn btn-primary" style={{ fontSize: '1.1rem', padding: '0.75rem 2rem' }}>+ Add Item</button>
                </div>
            </main>
            <style jsx>{`
                @media (max-width: 870px) {
                    .service-editor-main {
                        padding: 1rem !important;
                    }
                    .service-editor-top-bar {
                        flex-direction: column;
                        align-items: stretch !important;
                    }
                    .service-editor-header {
                        flex-direction: column;
                        align-items: stretch !important;
                    }
                    .header-input-group {
                        flex: 1 1 auto !important;
                        width: 100%;
                    }
                    .editor-actions {
                        flex-direction: column;
                        align-items: stretch !important;
                        margin-left: 0 !important;
                        margin-top: 1rem;
                        width: 100%;
                    }
                    .editor-actions button {
                        width: 100%;
                    }
                    .service-editor-container {
                        padding-bottom: 80px !important;
                    }
                }
            `}</style>
        </div>
    );
}
