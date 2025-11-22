import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { action } = body;

        if (action === 'start_item') {
            const { itemId } = body;
            const now = new Date().toISOString();

            db.prepare('UPDATE services SET active_item_id = ?, started_at = ? WHERE id = ?')
                .run(itemId, now, id);

            return NextResponse.json({ success: true });
        }

        if (action === 'stop_item') {
            db.prepare('UPDATE services SET active_item_id = NULL, started_at = NULL WHERE id = ?')
                .run(id);
            return NextResponse.json({ success: true });
        }

        if (action === 'update_time') {
            // offset in seconds. Positive adds time (delays start), negative removes time (advances start).
            const { offset } = body;

            const service = db.prepare('SELECT started_at FROM services WHERE id = ?').get(id) as { started_at: string };
            if (service && service.started_at) {
                const newStart = new Date(new Date(service.started_at).getTime() + offset * 1000).toISOString();
                db.prepare('UPDATE services SET started_at = ? WHERE id = ?').run(newStart, id);
            }
            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    } catch (error) {
        console.error('Control error:', error);
        return NextResponse.json({ error: 'Failed to execute control action' }, { status: 500 });
    }
}
