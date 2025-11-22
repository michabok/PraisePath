import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { title, description, duration, type, order_index, tech_audio, tech_video, tech_presenting, tech_lighting } = body;

        const stmt = db.prepare(`
      UPDATE items 
      SET title = ?, description = ?, duration = ?, type = ?, order_index = ?, 
          tech_audio = ?, tech_video = ?, tech_presenting = ?, tech_lighting = ?
      WHERE id = ?
    `);

        const info = stmt.run(
            title, description, duration, type, order_index,
            tech_audio, tech_video, tech_presenting, tech_lighting,
            id
        );

        if (info.changes === 0) {
            return NextResponse.json({ error: 'Item not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const stmt = db.prepare('DELETE FROM items WHERE id = ?');
        const info = stmt.run(id);

        if (info.changes === 0) {
            return NextResponse.json({ error: 'Item not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
    }
}
