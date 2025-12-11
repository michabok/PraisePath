import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
	try {
		const { id } = await params;
		const body = await request.json();
		const { action } = body;

		if (action === "start_item") {
			const { itemId } = body;
			const now = new Date().toISOString();

			db.prepare("UPDATE services SET active_item_id = ?, started_at = ? WHERE id = ?").run(itemId, now, id);

			return NextResponse.json({ success: true });
		}

		if (action === "stop_item") {
			db.prepare("UPDATE services SET active_item_id = NULL, started_at = NULL WHERE id = ?").run(id);
			return NextResponse.json({ success: true });
		}

		if (action === "update_time") {
			// offset in seconds. Positive adds time (delays start), negative removes time (advances start).
			const { offset } = body;

			const service = db.prepare("SELECT started_at FROM services WHERE id = ?").get(id) as {
				started_at: string;
			};
			if (service && service.started_at) {
				const newStart = new Date(new Date(service.started_at).getTime() + offset * 1000).toISOString();
				db.prepare("UPDATE services SET started_at = ? WHERE id = ?").run(newStart, id);
			}
			return NextResponse.json({ success: true });
		}

		if (action === "update_total_timer") {
			const { timerMode, timerDuration, timerTargetTime, timerOffset, timerStartedAt, timerPaused } = body;

			const updates: string[] = [];
			const values: unknown[] = [];

			if (timerMode !== undefined) {
				updates.push("total_timer_mode = ?");
				values.push(timerMode);
			}
			if (timerDuration !== undefined) {
				updates.push("total_timer_duration = ?");
				values.push(timerDuration);
			}
			if (timerTargetTime !== undefined) {
				updates.push("total_timer_target_time = ?");
				values.push(timerTargetTime || null);
			}
			if (timerOffset !== undefined) {
				updates.push("total_timer_offset = ?");
				values.push(timerOffset);
			}
			if (timerStartedAt !== undefined) {
				updates.push("total_timer_started_at = ?");
				values.push(timerStartedAt);
			}
			if (timerPaused !== undefined) {
				updates.push("total_timer_paused = ?");
				values.push(timerPaused ? 1 : 0);
			}

			if (updates.length > 0) {
				values.push(id);
				const query = `UPDATE services SET ${updates.join(", ")} WHERE id = ?`;
				db.prepare(query).run(...values);
			}

			return NextResponse.json({ success: true });
		}

		return NextResponse.json({ error: "Invalid action" }, { status: 400 });
	} catch (error) {
		console.error("Control error:", error);
		return NextResponse.json({ error: "Failed to execute control action" }, { status: 500 });
	}
}
