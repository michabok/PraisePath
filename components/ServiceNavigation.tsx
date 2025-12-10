'use client';

import Link from 'next/link';
import { Home, Eye, Edit, Play, Gamepad2 } from 'lucide-react';

interface ServiceNavigationProps {
    serviceId: string;
    mode: 'view' | 'edit' | 'live' | 'controller';
}

export default function ServiceNavigation({ serviceId, mode }: ServiceNavigationProps) {
    return (
        <>
            {/* Desktop Navigation */}
            <nav className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                {/* Home / Dashboard Icon */}
                <Link href="/" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--on-surface)',
                    textDecoration: 'none',
                    border: '1px solid var(--border)',
                    transition: 'background-color 0.2s'
                }} title="Dashboard">
                    <Home size={20} />
                </Link>

                <div style={{ height: '24px', width: '1px', backgroundColor: 'var(--border)' }}></div>

                {/* Navigation Links */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Link
                        href={`/service/${serviceId}/view`}
                        className={`btn ${mode === 'view' ? 'active' : ''}`}
                        style={{
                            backgroundColor: mode === 'view' ? 'var(--primary)' : 'var(--surface)',
                            color: mode === 'view' ? 'black' : 'var(--on-surface)',
                            opacity: mode === 'view' ? 1 : 0.7,
                            textDecoration: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            fontSize: '0.9rem'
                        }}
                    >
                        View
                    </Link>
                    <Link
                        href={`/service/${serviceId}/edit`}
                        className={`btn ${mode === 'edit' ? 'active' : ''}`}
                        style={{
                            backgroundColor: mode === 'edit' ? 'var(--secondary)' : 'var(--surface)',
                            color: mode === 'edit' ? 'black' : 'var(--on-surface)',
                            opacity: mode === 'edit' ? 1 : 0.7,
                            textDecoration: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            fontSize: '0.9rem'
                        }}
                    >
                        Edit
                    </Link>
                    <Link
                        href={`/service/${serviceId}/live`}
                        className={`btn ${mode === 'live' ? 'active' : ''}`}
                        style={{
                            backgroundColor: mode === 'live' ? '#f44336' : 'var(--surface)',
                            color: mode === 'live' ? 'white' : 'var(--on-surface)',
                            opacity: mode === 'live' ? 1 : 0.7,
                            textDecoration: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            fontSize: '0.9rem'
                        }}
                    >
                        Live
                    </Link>
                    <Link
                        href={`/service/${serviceId}/controller`}
                        className={`btn ${mode === 'controller' ? 'active' : ''}`}
                        style={{
                            backgroundColor: mode === 'controller' ? '#2196f3' : 'var(--surface)',
                            color: mode === 'controller' ? 'white' : 'var(--on-surface)',
                            opacity: mode === 'controller' ? 1 : 0.7,
                            textDecoration: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            fontSize: '0.9rem'
                        }}
                    >
                        Controller
                    </Link>
                </div>
            </nav>

            {/* Mobile Bottom Navigation */}
            <nav className="mobile-only" style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: '#1e1e1e', // Darker surface for contrast
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-around',
                alignItems: 'center',
                padding: '0.75rem 0.5rem',
                zIndex: 1000,
                boxShadow: '0 -4px 10px rgba(0,0,0,0.3)'
            }}>
                <Link href="/" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', color: 'var(--on-surface)', textDecoration: 'none', opacity: 0.7 }}>
                    <Home size={24} />
                    <span style={{ fontSize: '0.7rem' }}>Home</span>
                </Link>

                <Link href={`/service/${serviceId}/view`} style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none',
                    color: mode === 'view' ? 'var(--primary)' : 'var(--on-surface)',
                    opacity: mode === 'view' ? 1 : 0.7
                }}>
                    <Eye size={24} />
                    <span style={{ fontSize: '0.7rem' }}>View</span>
                </Link>

                <Link href={`/service/${serviceId}/edit`} style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none',
                    color: mode === 'edit' ? 'var(--secondary)' : 'var(--on-surface)',
                    opacity: mode === 'edit' ? 1 : 0.7
                }}>
                    <Edit size={24} />
                    <span style={{ fontSize: '0.7rem' }}>Edit</span>
                </Link>

                <Link href={`/service/${serviceId}/live`} style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none',
                    color: mode === 'live' ? '#f44336' : 'var(--on-surface)',
                    opacity: mode === 'live' ? 1 : 0.7
                }}>
                    <Play size={24} />
                    <span style={{ fontSize: '0.7rem' }}>Live</span>
                </Link>

                <Link href={`/service/${serviceId}/controller`} style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textDecoration: 'none',
                    color: mode === 'controller' ? '#2196f3' : 'var(--on-surface)',
                    opacity: mode === 'controller' ? 1 : 0.7
                }}>
                    <Gamepad2 size={24} />
                    <span style={{ fontSize: '0.7rem' }}>Control</span>
                </Link>
            </nav>

            {/* Spacer for mobile bottom nav to prevent content overlap */}

        </>
    );
}
