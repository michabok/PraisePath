'use client';

import Link from 'next/link';

interface ServiceNavigationProps {
    serviceId: string;
    mode: 'view' | 'edit' | 'live' | 'controller';
}

export default function ServiceNavigation({ serviceId, mode }: ServiceNavigationProps) {
    return (
        <nav style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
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
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                    <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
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
    );
}
