export type TotalTimerMode = "countdown" | "countdown-to-time" | "elapsed";

export interface TotalTimerInput {
	mode?: string | null;
	duration?: number | null;
	targetTime?: string | null;
	offset?: number | null;
	paused?: boolean | number | null;
	startedAt?: string | Date | null;
	startTimeOverride?: Date | null;
	now: Date;
}

export interface TotalTimerResult {
	display: string;
	isOvertime: boolean;
}

/**
 * Formats a duration in seconds into `M:SS` or `H:MM:SS`, preserving negative signs.
 */
export function formatTotalTime(totalSeconds: number): string {
	const isNegative = totalSeconds < 0;
	const absSeconds = Math.abs(totalSeconds);
	const hours = Math.floor(absSeconds / 3600);
	const minutes = Math.floor((absSeconds % 3600) / 60);
	const seconds = Math.floor(absSeconds % 60);

	const sign = isNegative ? "-" : "";
	if (hours > 0) {
		return `${sign}${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
	}
	return `${sign}${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function calculateElapsedFromStartTime(startTime: Date, now: Date, offset: number): TotalTimerResult {
	const lastOccurrence = new Date(now);
	lastOccurrence.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);

	if (lastOccurrence > now) {
		const timeUntil = Math.floor((lastOccurrence.getTime() - now.getTime()) / 1000);
		if (timeUntil < 3600) {
			return { display: formatTotalTime(-timeUntil + offset), isOvertime: false };
		}
		lastOccurrence.setDate(lastOccurrence.getDate() - 1);
	}

	const elapsed = Math.floor((now.getTime() - lastOccurrence.getTime()) / 1000);
	return { display: formatTotalTime(elapsed + offset), isOvertime: false };
}

/**
 * Computes the formatted Total Service Timer display string and overtime state.
 */
export function calculateTotalTimer({
	mode,
	duration,
	targetTime,
	offset,
	paused,
	startedAt,
	startTimeOverride,
	now,
}: TotalTimerInput): TotalTimerResult {
	const timerMode: TotalTimerMode =
		mode === "countdown" || mode === "countdown-to-time" || mode === "elapsed" ? mode : "elapsed";
	const timerDuration = duration ?? 1800;
	const timerOffset = offset ?? 0;
	const isPaused = paused === 1 || paused === true;
	const startedDate = startedAt ? (startedAt instanceof Date ? startedAt : new Date(startedAt)) : null;

	if (!startedDate || isPaused) {
		if (timerMode === "countdown") {
			const total = timerDuration + timerOffset;
			return { display: formatTotalTime(total), isOvertime: total < 0 };
		}
		if (timerMode === "countdown-to-time" && targetTime) {
			const [hours, minutes] = targetTime.split(":");
			const target = new Date(now);
			target.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
			const diff = Math.floor((target.getTime() - now.getTime()) / 1000);
			const remaining = diff + timerOffset;
			return { display: formatTotalTime(remaining), isOvertime: remaining < 0 };
		}
		if (timerMode === "elapsed" && startTimeOverride) {
			return calculateElapsedFromStartTime(startTimeOverride, now, timerOffset);
		}
		return { display: formatTotalTime(timerOffset), isOvertime: false };
	}

	const elapsed = Math.floor((now.getTime() - startedDate.getTime()) / 1000);
	const adjustedTime = elapsed + timerOffset;

	if (timerMode === "elapsed") {
		if (startTimeOverride) {
			return calculateElapsedFromStartTime(startTimeOverride, now, timerOffset);
		}
		return { display: formatTotalTime(adjustedTime), isOvertime: false };
	}

	if (timerMode === "countdown") {
		const remaining = timerDuration - adjustedTime;
		return { display: formatTotalTime(remaining), isOvertime: remaining < 0 };
	}

	if (timerMode === "countdown-to-time" && targetTime) {
		const [hours, minutes] = targetTime.split(":");
		const target = new Date(startedDate);
		target.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
		const remaining = Math.floor((target.getTime() - now.getTime()) / 1000) + timerOffset;
		return { display: formatTotalTime(remaining), isOvertime: remaining < 0 };
	}

	return { display: "00:00", isOvertime: false };
}
