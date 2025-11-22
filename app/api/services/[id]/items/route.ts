import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const stmt = db.prepare('SELECT * FROM items WHERE service_id = ? ORDER BY order_index ASC');
        const items = stmt.all(id);
        return NextResponse.json(items);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 });
    }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const body = await request.json();
        const { title, duration, type, order_index } = body;
        const { id } = await params;
        const service_id = id;

        const stmt = db.prepare(`
      INSERT INTO items (service_id, title, description, duration, type, order_index, tech_audio, tech_video, tech_presenting, tech_lighting)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        const info = stmt.run(
            service_id,
            title,
            body.description || '',
            duration || 0,
            type || 'normal',
            order_index || 0,
            body.tech_audio || '',
            body.tech_video || '',
            body.tech_presenting || '',
            body.tech_lighting || ''
        );

        return NextResponse.json({ id: info.lastInsertRowid, ...body }, { status: 201 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
    }
}
