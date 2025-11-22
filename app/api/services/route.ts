import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
    try {
        const stmt = db.prepare('SELECT * FROM services ORDER BY created_at DESC');
        const services = stmt.all();
        return NextResponse.json(services);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch services' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { title, start_time } = body;

        if (!title || !start_time) {
            return NextResponse.json({ error: 'Title and start_time are required' }, { status: 400 });
        }

        const stmt = db.prepare('INSERT INTO services (title, start_time) VALUES (?, ?)');
        const info = stmt.run(title, start_time);

        return NextResponse.json({ id: info.lastInsertRowid, title, start_time }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create service' }, { status: 500 });
    }
}
