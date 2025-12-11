"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import ServiceNavigation from "@/components/ServiceNavigation";

interface Item {
	id: number;
	title: string;
	description: string;
	duration: number;
	type: string;
	tech_audio?: string;
	tech_video?: string;
	tech_presenting?: string;
	tech_lighting?: string;
}

interface Service {
	id: number;
	title: string;
	start_time: string;
	active_item_id?: number;
	started_at?: string;
}

type TimerMode = "countdown" | "countdown-to-time" | "elapsed";

export default function ControllerPage() {
	const params = useParams();
	const serviceId = params.id as string;
	const [service, setService] = useState<Service | null>(null);
	const [items, setItems] = useState<Item[]>([]);
	const [loading, setLoading] = useState(true);
	const [currentTime, setCurrentTime] = useState(new Date());
	const [showTechInfo, setShowTechInfo] = useState(false);

	// Total Timer State
	const [totalTimerCollapsed, setTotalTimerCollapsed] = useState(true);
	const [timerMode, setTimerMode] = useState<TimerMode>("elapsed");
	const [timerStartTime, setTimerStartTime] = useState<Date | null>(null);
	const [timerTargetTime, setTimerTargetTime] = useState<string>("");
	const [timerDuration, setTimerDuration] = useState<number>(1800); // 30 minutes default
	const [timerPaused, setTimerPaused] = useState(false);
	const [timerOffset, setTimerOffset] = useState(0); // seconds to add/subtract
	const timerStartRef = useRef<Date | null>(null);

	const fetchData = useCallback(async () => {
		try {
			const [serviceRes, itemsRes] = await Promise.all([
				fetch(`/api/services/${serviceId}`),
				fetch(`/api/services/${serviceId}/items`),
			]);

			if (serviceRes.ok && itemsRes.ok) {
				const serviceData = await serviceRes.json();
				const itemsData = await itemsRes.json();
				setService(serviceData);
				setItems(itemsData);

				// Sync timer state from database
				if (serviceData.total_timer_mode) {
					setTimerMode(serviceData.total_timer_mode as TimerMode);
				}
				if (serviceData.total_timer_duration !== undefined) {
					setTimerDuration(serviceData.total_timer_duration);
				}
				if (serviceData.total_timer_target_time) {
					setTimerTargetTime(serviceData.total_timer_target_time);
				}
				if (serviceData.total_timer_offset !== undefined) {
					setTimerOffset(serviceData.total_timer_offset);
				}
				if (serviceData.total_timer_paused !== undefined) {
					setTimerPaused(serviceData.total_timer_paused === 1 || serviceData.total_timer_paused === true);
				}
				if (serviceData.total_timer_started_at) {
					timerStartRef.current = new Date(serviceData.total_timer_started_at);
				} else {
					timerStartRef.current = null;
				}
			}
		} catch (error) {
			console.error("Error fetching data", error);
		} finally {
			setLoading(false);
		}
	}, [serviceId]);

	useEffect(() => {
		fetchData();
		const interval = setInterval(fetchData, 2000);
		const timer = setInterval(() => setCurrentTime(new Date()), 1000);
		return () => {
			clearInterval(interval);
			clearInterval(timer);
		};
	}, [fetchData]);

	const handleControl = async (action: string, payload: Record<string, unknown> = {}) => {
		try {
			await fetch(`/api/services/${serviceId}/control`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action, ...payload }),
			});
			fetchData(); // Immediate refresh
		} catch (error) {
			console.error("Control error", error);
		}
	};

	const triggerItem = (itemId: number) => {
		handleControl("start_item", { itemId });
	};

	const stopService = () => {
		if (confirm("Are you sure you want to stop the current item?")) {
			handleControl("stop_item");
		}
	};

	const adjustTime = (seconds: number) => {
		handleControl("update_time", { offset: seconds });
	};

	// Total Timer Functions
	const startTimer = async () => {
		if (!timerStartRef.current || timerPaused) {
			// If resuming from pause, calculate the time we need to subtract to keep display consistent

			if (timerPaused && timerStartRef.current) {
				// We're resuming - adjust the offset so the display stays the same
				const { display: currentDisplay } = calculateTotalTimer();

				// Calculate what the total seconds value should be
				let targetSeconds = 0;
				if (timerMode === "elapsed") {
					// Extract seconds from display (could be negative)
					const isNegative = currentDisplay.startsWith("-");
					const timeStr = currentDisplay.replace("-", "");
					const parts = timeStr.split(":");
					if (parts.length === 3) {
						targetSeconds = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
					} else {
						targetSeconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
					}
					if (isNegative) targetSeconds = -targetSeconds;
				} else if (timerMode === "countdown") {
					const isNegative = currentDisplay.startsWith("-");
					const timeStr = currentDisplay.replace("-", "");
					const parts = timeStr.split(":");
					if (parts.length === 3) {
						targetSeconds = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
					} else {
						targetSeconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
					}
					if (isNegative) targetSeconds = -targetSeconds;
				} else if (timerMode === "countdown-to-time" && timerTargetTime) {
					const [hours, minutes] = timerTargetTime.split(":");
					const target = new Date();
					target.setHours(parseInt(hours), parseInt(minutes), 0, 0);

					const isNegative = currentDisplay.startsWith("-");
					const timeStr = currentDisplay.replace("-", "");
					const parts = timeStr.split(":");
					if (parts.length === 3) {
						targetSeconds = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
					} else {
						targetSeconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
					}
					if (isNegative) targetSeconds = -targetSeconds;
				}

				// Set new start time and offset to match the current display
				timerStartRef.current = currentTime;
				let newOffset = targetSeconds;

				// For countdown mode, adjust offset so remaining = timerDuration - (elapsed + offset) = targetSeconds
				// Therefore: offset = timerDuration - targetSeconds
				if (timerMode === "countdown") {
					newOffset = timerDuration - targetSeconds;
				}

				setTimerOffset(newOffset);

				setTimerPaused(false);
				await handleControl("update_total_timer", {
					timerStartedAt: currentTime.toISOString(),
					timerOffset: newOffset,
					timerPaused: false,
				});
			} else {
				// Starting fresh - preserve any adjustments made before pressing play
				timerStartRef.current = currentTime;

				// For countdown mode, when starting fresh we need to convert the paused offset
				// to a running offset. When paused: display = timerDuration + offset
				// When running: display = timerDuration - (elapsed + offset)
				// So we need: timerDuration - (0 + newOffset) = timerDuration + oldOffset
				// Therefore: newOffset = -oldOffset
				if (timerMode === "countdown") {
					setTimerOffset(-timerOffset);
					await handleControl("update_total_timer", {
						timerStartedAt: currentTime.toISOString(),
						timerOffset: -timerOffset,
						timerPaused: false,
					});
				} else {
					setTimerPaused(false);
					await handleControl("update_total_timer", {
						timerStartedAt: currentTime.toISOString(),
						timerPaused: false,
					});
				}
			}
		}
	};

	const pauseTimer = async () => {
		const newPausedState = !timerPaused;
		setTimerPaused(newPausedState);

		if (newPausedState && timerStartRef.current) {
			// When pausing, capture the current displayed countdown value as the new reference point
			const elapsed = Math.floor((currentTime.getTime() - timerStartRef.current.getTime()) / 1000);
			let newOffset = timerOffset;

			if (timerMode === "countdown") {
				// For countdown: we want to freeze the display at its current value
				// Current display = timerDuration - (elapsed + timerOffset)
				// So we need: timerDuration + newOffset = timerDuration - (elapsed + timerOffset)
				// Therefore: newOffset = -(elapsed + timerOffset)
				newOffset = -(elapsed + timerOffset);
			} else if (timerMode === "countdown-to-time") {
				// For countdown-to-time, capture the time delta
				newOffset = timerOffset + elapsed;
			} else {
				// For elapsed mode
				newOffset = timerOffset + elapsed;
			}

			setTimerOffset(newOffset);

			await handleControl("update_total_timer", {
				timerOffset: newOffset,
				timerPaused: true,
			});
		} else {
			// When resuming, just mark as unpaused - startTimer will handle the logic
			await handleControl("update_total_timer", {
				timerPaused: false,
			});
		}
	};

	const resetTimer = async () => {
		timerStartRef.current = null;
		setTimerOffset(0);
		setTimerPaused(false);
		await handleControl("update_total_timer", {
			timerStartedAt: null,
			timerOffset: 0,
			timerPaused: false,
		});
	};

	const adjustTotalTimer = async (seconds: number) => {
		let newOffset = timerOffset + seconds;

		// In countdown mode when running, the offset effect is inverted
		// because: remaining = timerDuration - (elapsed + offset)
		if (timerMode === "countdown" && timerStartRef.current && !timerPaused) {
			newOffset = timerOffset - seconds;
		}

		setTimerOffset(newOffset);
		await handleControl("update_total_timer", {
			timerOffset: newOffset,
		});
	};

	const formatTime = (totalSeconds: number): string => {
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
	};

	// Calculate total timer display
	const calculateTotalTimer = (): { display: string; isOvertime: boolean } => {
		if (!timerStartRef.current || timerPaused) {
			if (timerMode === "countdown") {
				return { display: formatTime(timerDuration + timerOffset), isOvertime: false };
			} else if (timerMode === "countdown-to-time" && timerTargetTime) {
				const [hours, minutes] = timerTargetTime.split(":");
				const target = new Date();
				target.setHours(parseInt(hours), parseInt(minutes), 0, 0);
				const diff = Math.floor((target.getTime() - currentTime.getTime()) / 1000);
				return { display: formatTime(diff + timerOffset), isOvertime: diff < 0 };
			} else if (timerMode === "elapsed" && timerStartTime) {
				// Elapsed mode with start time logic
				const now = currentTime;
				const lastOccurrence = new Date(now);
				lastOccurrence.setHours(timerStartTime.getHours(), timerStartTime.getMinutes(), 0, 0);

				// If we haven't reached today's occurrence yet, check if we should countdown to it
				if (lastOccurrence > now) {
					const timeUntil = Math.floor((lastOccurrence.getTime() - now.getTime()) / 1000);
					// If less than 1 hour ahead, show countdown
					if (timeUntil < 3600) {
						return { display: formatTime(-timeUntil + timerOffset), isOvertime: false };
					}
				}

				// Otherwise, show elapsed time from the last occurrence
				if (lastOccurrence > now) {
					// Time hasn't reached yet and it's more than 1 hour away, use yesterday's occurrence
					lastOccurrence.setDate(lastOccurrence.getDate() - 1);
				}

				const elapsed = Math.floor((now.getTime() - lastOccurrence.getTime()) / 1000);
				return { display: formatTime(elapsed + timerOffset), isOvertime: false };
			}
			return { display: formatTime(timerOffset), isOvertime: false };
		}

		const elapsed = Math.floor((currentTime.getTime() - timerStartRef.current.getTime()) / 1000);
		const adjustedTime = elapsed + timerOffset;

		if (timerMode === "elapsed") {
			if (timerStartTime) {
				// Elapsed mode with start time logic
				const now = currentTime;
				const lastOccurrence = new Date(now);
				lastOccurrence.setHours(timerStartTime.getHours(), timerStartTime.getMinutes(), 0, 0);

				// If we haven't reached today's occurrence yet, check if we should countdown to it
				if (lastOccurrence > now) {
					const timeUntil = Math.floor((lastOccurrence.getTime() - now.getTime()) / 1000);
					// If less than 1 hour ahead, show countdown
					if (timeUntil < 3600) {
						return { display: formatTime(-timeUntil + timerOffset), isOvertime: false };
					}
				}

				// Otherwise, show elapsed time from the last occurrence
				if (lastOccurrence > now) {
					// Time hasn't reached yet and it's more than 1 hour away, use yesterday's occurrence
					lastOccurrence.setDate(lastOccurrence.getDate() - 1);
				}

				const elapsedFromStart = Math.floor((now.getTime() - lastOccurrence.getTime()) / 1000);
				return { display: formatTime(elapsedFromStart + timerOffset), isOvertime: false };
			}
			return { display: formatTime(adjustedTime), isOvertime: false };
		} else if (timerMode === "countdown") {
			const remaining = timerDuration - adjustedTime;
			return { display: formatTime(remaining), isOvertime: remaining < 0 };
		} else if (timerMode === "countdown-to-time" && timerTargetTime) {
			const [hours, minutes] = timerTargetTime.split(":");
			const target = new Date(timerStartRef.current);
			target.setHours(parseInt(hours), parseInt(minutes), 0, 0);
			const remaining = Math.floor((target.getTime() - currentTime.getTime()) / 1000) + timerOffset;
			return { display: formatTime(remaining), isOvertime: remaining < 0 };
		}

		return { display: "00:00", isOvertime: false };
	};

	const totalTimerResult = calculateTotalTimer();

	if (loading) return <div className="p-8 text-center">Loading...</div>;
	if (!service) return <div className="p-8 text-center">Service not found</div>;

	const activeItem = items.find((i) => i.id === service.active_item_id);
	const activeIndex = items.findIndex((i) => i.id === service.active_item_id);

	// Determine next item logic
	let nextItem: Item | null = null;
	if (activeIndex !== -1 && activeIndex < items.length - 1) {
		nextItem = items[activeIndex + 1];
	} else if (items.length > 0 && !activeItem) {
		nextItem = items[0];
	}

	// Timer calculation
	let timerDisplay = "00:00";
	let isOvertime = false;
	if (activeItem && service.started_at) {
		const start = new Date(service.started_at);
		const end = new Date(start.getTime() + activeItem.duration * 1000);
		const diff = (end.getTime() - currentTime.getTime()) / 1000;
		const absDiff = Math.abs(diff);
		const mins = Math.floor(absDiff / 60);
		const secs = Math.floor(absDiff % 60);
		const sign = diff < 0 ? "-" : "";
		timerDisplay = `${sign}${mins}:${secs.toString().padStart(2, "0")}`;
		isOvertime = diff < 0;
	}

	return (
		<div
			style={{
				minHeight: "100vh",
				backgroundColor: "var(--background)",
				color: "var(--on-background)",
				display: "flex",
				flexDirection: "column",
			}}
		>
			{/* Header */}
			<header
				style={{
					padding: "1rem",
					borderBottom: "1px solid var(--border)",
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					backgroundColor: "var(--surface)",
				}}
			>
				<div>
					<div style={{ marginBottom: "1rem" }}>
						<ServiceNavigation serviceId={serviceId} mode="controller" />
					</div>
					<h1 style={{ fontSize: "1.2rem", fontWeight: "bold" }}>{service.title}</h1>
					<div style={{ fontSize: "0.9rem", opacity: 0.7 }}>Controller</div>
				</div>
				<div style={{ fontFamily: "monospace", fontSize: "1.2rem" }}>{currentTime.toLocaleTimeString()}</div>
			</header>

			<main
				style={{
					flex: 1,
					display: "flex",
					flexDirection: "column",
					padding: "1rem",
					gap: "1rem",
					maxWidth: "1400px",
					margin: "0 auto",
					width: "100%",
				}}
				className="controller-main"
			>
				{/* TOTAL TIMER BOX */}
				<section
					style={{
						backgroundColor: "var(--surface)",
						borderRadius: "12px",
						border: `2px solid ${totalTimerResult.isOvertime ? "var(--error)" : "var(--secondary)"}`,
						overflow: "hidden",
						transition: "all 0.3s ease",
					}}
				>
					{/* Timer Header */}
					<div
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							padding: "1rem",
							borderBottom: totalTimerCollapsed ? "none" : "1px solid var(--border)",
							cursor: "pointer",
							backgroundColor: totalTimerCollapsed ? "transparent" : "rgba(3, 218, 198, 0.05)",
						}}
						onClick={() => setTotalTimerCollapsed(!totalTimerCollapsed)}
					>
						<div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
							<span
								style={{
									transform: totalTimerCollapsed ? "rotate(-90deg)" : "rotate(0deg)",
									transition: "transform 0.3s ease",
									fontSize: "1.2rem",
									color: "var(--secondary)",
								}}
							>
								▼
							</span>
							<h3
								style={{
									fontSize: "1rem",
									fontWeight: "bold",
									color: "var(--secondary)",
									textTransform: "uppercase",
									letterSpacing: "1px",
								}}
							>
								Total Service Timer
							</h3>
						</div>
						{totalTimerCollapsed && (
							<div
								style={{
									fontSize: "1.5rem",
									fontFamily: "monospace",
									fontWeight: "bold",
									color: totalTimerResult.isOvertime ? "var(--error)" : "var(--on-background)",
								}}
							>
								{totalTimerResult.display}
							</div>
						)}
					</div>

					{/* Timer Content */}
					{!totalTimerCollapsed && (
						<div style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
							{/* Configuration Row */}
							<div
								style={{
									display: "grid",
									gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
									gap: "1rem",
								}}
							>
								{/* Timer Mode Dropdown */}
								<div>
									<label
										style={{
											display: "block",
											fontSize: "0.75rem",
											opacity: 0.7,
											marginBottom: "0.5rem",
											textTransform: "uppercase",
										}}
									>
										Timer Mode
									</label>
									<select
										value={timerMode}
										onChange={(e) => {
											const newMode = e.target.value as TimerMode;
											setTimerMode(newMode);
											handleControl("update_total_timer", { timerMode: newMode });
											timerStartRef.current = null;
											setTimerStartTime(null);
											setTimerOffset(0);
											setTimerPaused(false);
										}}
										className="input"
										style={{ width: "100%", cursor: "pointer" }}
									>
										<option value="elapsed">Elapsed Time (Up)</option>
										<option value="countdown">Countdown (Duration)</option>
										<option value="countdown-to-time">Countdown to Time</option>
									</select>
								</div>

								{/* Time Configuration */}
								<div>
									<label
										style={{
											display: "block",
											fontSize: "0.75rem",
											opacity: 0.7,
											marginBottom: "0.5rem",
											textTransform: "uppercase",
										}}
									>
										{timerMode === "countdown"
											? "Duration"
											: timerMode === "countdown-to-time"
											? "Target Time"
											: "Start Time (optional)"}
									</label>
									{timerMode === "countdown" ? (
										<div style={{ display: "flex", gap: "0.5rem" }}>
											<div style={{ flex: 1 }}>
												<label
													style={{
														fontSize: "0.65rem",
														opacity: 0.6,
														display: "block",
														marginBottom: "0.25rem",
													}}
												>
													Minutes
												</label>
												<input
													type="number"
													value={Math.floor(timerDuration / 60)}
													onChange={(e) => {
														const minutes = parseInt(e.target.value || "0");
														const seconds = timerDuration % 60;
														const newDuration = minutes * 60 + seconds;
														setTimerDuration(newDuration);
														handleControl("update_total_timer", {
															timerDuration: newDuration,
														});
													}}
													className="input"
													style={{ width: "100%" }}
													min="0"
												/>
											</div>
											<div style={{ flex: 1 }}>
												<label
													style={{
														fontSize: "0.65rem",
														opacity: 0.6,
														display: "block",
														marginBottom: "0.25rem",
													}}
												>
													Seconds
												</label>
												<input
													type="number"
													value={timerDuration % 60}
													onChange={(e) => {
														const seconds = parseInt(e.target.value || "0");
														const minutes = Math.floor(timerDuration / 60);
														const newDuration = minutes * 60 + Math.min(seconds, 59);
														setTimerDuration(newDuration);
														handleControl("update_total_timer", {
															timerDuration: newDuration,
														});
													}}
													className="input"
													style={{ width: "100%" }}
													min="0"
													max="59"
												/>
											</div>
										</div>
									) : timerMode === "countdown-to-time" ? (
										<input
											type="time"
											value={timerTargetTime}
											onChange={(e) => {
												setTimerTargetTime(e.target.value);
												handleControl("update_total_timer", {
													timerTargetTime: e.target.value,
												});
											}}
											className="input"
											style={{ width: "100%" }}
										/>
									) : (
										<input
											type="time"
											value={
												timerStartTime
													? `${timerStartTime
															.getHours()
															.toString()
															.padStart(2, "0")}:${timerStartTime
															.getMinutes()
															.toString()
															.padStart(2, "0")}`
													: ""
											}
											onChange={(e) => {
												if (e.target.value) {
													const [hours, minutes] = e.target.value.split(":");
													const date = new Date();
													date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
													setTimerStartTime(date);
												} else {
													setTimerStartTime(null);
												}
											}}
											className="input"
											style={{ width: "100%" }}
										/>
									)}
								</div>
							</div>

							{/* Timer Display & Controls */}
							<div
								style={{
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									gap: "2rem",
									padding: "2rem 0",
									borderTop: "1px solid var(--border)",
									borderBottom: "1px solid var(--border)",
								}}
								className="total-timer-display"
							>
								{/* Timer Display */}
								<div
									style={{
										fontSize: "4rem",
										fontFamily: "monospace",
										fontWeight: "bold",
										color: totalTimerResult.isOvertime ? "var(--error)" : "var(--secondary)",
										lineHeight: 1,
										textAlign: "center",
									}}
								>
									{totalTimerResult.display}
								</div>
							</div>

							{/* Control Buttons */}
							<div
								style={{
									display: "flex",
									justifyContent: "center",
									alignItems: "center",
									gap: "1rem",
									flexWrap: "wrap",
								}}
								className="total-timer-controls"
							>
								<button
									onClick={adjustTotalTimer.bind(null, 60)}
									className="btn"
									style={{
										backgroundColor: "var(--surface)",
										color: "var(--secondary)",
										fontSize: "1rem",
										padding: "0.75rem 1.5rem",
										fontWeight: "bold",
										border: "2px solid var(--secondary)",
									}}
								>
									+1m
								</button>
								<button
									onClick={adjustTotalTimer.bind(null, -60)}
									className="btn"
									style={{
										backgroundColor: "var(--surface)",
										color: "var(--secondary)",
										fontSize: "1rem",
										padding: "0.75rem 1.5rem",
										fontWeight: "bold",
										border: "2px solid var(--secondary)",
									}}
								>
									-1m
								</button>
								<button
									onClick={() => {
										if (timerMode !== "countdown-to-time") {
											if (timerStartRef.current && !timerPaused) {
												pauseTimer();
											} else {
												startTimer();
											}
										}
									}}
									className="btn"
									style={{
										backgroundColor:
											timerPaused || !timerStartRef.current
												? "var(--secondary)"
												: "var(--surface)",
										color:
											timerPaused || !timerStartRef.current
												? "var(--on-primary)"
												: "var(--secondary)",
										fontSize: "1rem",
										padding: "0.75rem 2rem",
										fontWeight: "bold",
										border: `2px solid var(--secondary)`,
										opacity: timerMode === "countdown-to-time" ? 0.5 : 1,
										cursor: timerMode === "countdown-to-time" ? "not-allowed" : "pointer",
									}}
									disabled={timerMode === "countdown-to-time"}
								>
									{timerPaused || !timerStartRef.current ? "▶ Play" : "⏸ Pause"}
								</button>
								<button
									onClick={resetTimer}
									className="btn"
									style={{
										backgroundColor: "var(--surface)",
										color: "var(--error)",
										fontSize: "1rem",
										padding: "0.75rem 1.5rem",
										fontWeight: "bold",
										border: "2px solid var(--error)",
									}}
								>
									Reset
								</button>
							</div>
						</div>
					)}
				</section>

				{/* TOP SECTION: ACTIVE ITEM & TIMER (Primary Focus) */}
				<section
					style={{
						display: "grid",
						gridTemplateColumns: "1fr",
						gap: "1rem",
					}}
				>
					<div
						style={{
							backgroundColor: "var(--surface)",
							borderRadius: "12px",
							padding: "1.5rem",
							border: activeItem
								? `1px solid ${isOvertime ? "var(--error)" : "var(--primary)"}`
								: "1px solid var(--border)",
							display: "flex",
							flexDirection: "column",
							gap: "1rem",
						}}
					>
						<div
							style={{
								display: "flex",
								justifyContent: "space-between",
								alignItems: "flex-start",
							}}
							className="controller-active-item"
						>
							<div>
								<h3
									style={{
										color: isOvertime ? "var(--error)" : "var(--primary)",
										textTransform: "uppercase",
										fontSize: "0.8rem",
										letterSpacing: "1px",
										marginBottom: "0.5rem",
									}}
								>
									{activeItem ? "Now Playing" : "Status"}
								</h3>
								<div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>
									{activeItem ? activeItem.title : "No item active"}
								</div>
								{/* Description Display */}
								{activeItem && activeItem.description && (
									<div
										style={{
											marginTop: "0.5rem",
											fontSize: "1rem",
											opacity: 0.8,
											flex: 1,
											...(showTechInfo
												? { whiteSpace: "pre-wrap" }
												: {
														display: "-webkit-box",
														WebkitLineClamp: 2,
														WebkitBoxOrient: "vertical",
														overflow: "hidden",
														textOverflow: "ellipsis",
												  }),
										}}
									>
										{activeItem.description}
									</div>
								)}{" "}
								{activeItem && (
									<button
										onClick={() => setShowTechInfo(!showTechInfo)}
										style={{
											marginTop: "0.5rem",
											background: "none",
											border: "none",
											color: "var(--primary)",
											cursor: "pointer",
											fontSize: "0.9rem",
											padding: 0,
											textDecoration: "underline",
										}}
									>
										{showTechInfo ? "Hide More Info" : "Show More Info"}
									</button>
								)}
								{/* Tech Info Panel */}
								{activeItem && showTechInfo && (
									<div
										style={{
											marginTop: "1rem",
											padding: "1rem",
											backgroundColor: "rgba(0,0,0,0.2)",
											borderRadius: "8px",
											display: "grid",
											gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
											gap: "1rem",
										}}
									>
										{activeItem.tech_audio && (
											<div>
												<div
													style={{
														fontSize: "0.75rem",
														opacity: 0.7,
														textTransform: "uppercase",
													}}
												>
													Audio
												</div>
												<div>{activeItem.tech_audio}</div>
											</div>
										)}
										{activeItem.tech_video && (
											<div>
												<div
													style={{
														fontSize: "0.75rem",
														opacity: 0.7,
														textTransform: "uppercase",
													}}
												>
													Video
												</div>
												<div>{activeItem.tech_video}</div>
											</div>
										)}
										{activeItem.tech_presenting && (
											<div>
												<div
													style={{
														fontSize: "0.75rem",
														opacity: 0.7,
														textTransform: "uppercase",
													}}
												>
													Presenting
												</div>
												<div>{activeItem.tech_presenting}</div>
											</div>
										)}
										{activeItem.tech_lighting && (
											<div>
												<div
													style={{
														fontSize: "0.75rem",
														opacity: 0.7,
														textTransform: "uppercase",
													}}
												>
													Lighting
												</div>
												<div>{activeItem.tech_lighting}</div>
											</div>
										)}
										{!activeItem.tech_audio &&
											!activeItem.tech_video &&
											!activeItem.tech_presenting &&
											!activeItem.tech_lighting && (
												<div style={{ opacity: 0.5, fontStyle: "italic" }}>
													No technical notes for this item.
												</div>
											)}
									</div>
								)}
							</div>

							{activeItem && (
								<div
									style={{ display: "flex", alignItems: "center", gap: "2rem" }}
									className="controller-timer-controls"
								>
									<div style={{ textAlign: "right" }}>
										<div
											style={{
												fontSize: "3rem",
												fontFamily: "monospace",
												fontWeight: "bold",
												color: isOvertime ? "var(--error)" : "var(--on-background)",
												lineHeight: 1,
											}}
										>
											{timerDisplay}
										</div>
									</div>
									<div
										style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
										className="timer-buttons"
									>
										<button
											onClick={() => adjustTime(60)}
											className="btn"
											style={{
												backgroundColor: "var(--surface)",
												color: "var(--primary)",
												fontSize: "1.2rem",
												padding: "0.75rem 1.5rem",
												fontWeight: "bold",
												border: "2px solid var(--primary)",
											}}
										>
											+1m
										</button>
										<button
											onClick={() => adjustTime(-60)}
											className="btn"
											style={{
												backgroundColor: "var(--surface)",
												color: "var(--primary)",
												fontSize: "1.2rem",
												padding: "0.75rem 1.5rem",
												fontWeight: "bold",
												border: "2px solid var(--primary)",
											}}
										>
											-1m
										</button>
									</div>
								</div>
							)}
						</div>
					</div>
				</section>

				{/* MIDDLE SECTION: NEXT ITEM TRIGGER (Secondary Focus) */}
				<section style={{ flex: "0 0 auto" }}>
					{nextItem ? (
						<button
							onClick={() => triggerItem(nextItem.id)}
							style={{
								width: "100%",
								padding: "2rem",
								backgroundColor: "var(--secondary)",
								color: "#000",
								border: "none",
								borderRadius: "12px",
								cursor: "pointer",
								display: "flex",
								flexDirection: "column",
								alignItems: "center",
								justifyContent: "center",
								gap: "0.5rem",
								boxShadow: "0 4px 20px rgba(3, 218, 198, 0.3)",
								transition: "transform 0.1s",
							}}
							className="hover-scale"
						>
							<span
								style={{
									fontSize: "1rem",
									textTransform: "uppercase",
									letterSpacing: "2px",
									fontWeight: "bold",
								}}
							>
								Trigger Next Item
							</span>
							<span style={{ fontSize: "2.5rem", fontWeight: "bold", textAlign: "center" }}>
								{nextItem.title}
							</span>
							<span style={{ fontSize: "1rem", opacity: 0.8 }}>
								Duration: {Math.floor(nextItem.duration / 60)}:
								{(nextItem.duration % 60).toString().padStart(2, "0")}
							</span>
						</button>
					) : (
						<div
							style={{
								padding: "2rem",
								backgroundColor: "var(--surface)",
								borderRadius: "12px",
								textAlign: "center",
								opacity: 0.5,
								border: "1px dashed var(--border)",
							}}
						>
							End of Service
						</div>
					)}
				</section>

				{/* BOTTOM SECTION: ITEM LIST */}
				<section
					style={{
						flex: 1,
						overflowY: "auto",
						backgroundColor: "var(--surface)",
						borderRadius: "12px",
						border: "1px solid var(--border)",
					}}
				>
					<div
						style={{
							padding: "1rem",
							borderBottom: "1px solid var(--border)",
							fontWeight: "bold",
							opacity: 0.7,
						}}
					>
						Run Sheet
					</div>
					<div>
						{items.map((item, index) => {
							const isActive = item.id === service.active_item_id;
							const isNext = nextItem?.id === item.id;

							return (
								<div
									key={item.id}
									style={{
										padding: "1rem",
										borderBottom: "1px solid var(--border)",
										backgroundColor: isActive ? "rgba(187, 134, 252, 0.1)" : "transparent",
										borderLeft: isActive
											? "4px solid var(--primary)"
											: isNext
											? "4px solid var(--secondary)"
											: "4px solid transparent",
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
									}}
								>
									<div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
										<span style={{ fontFamily: "monospace", opacity: 0.5 }}>
											{(index + 1).toString().padStart(2, "0")}
										</span>
										<span style={{ fontWeight: isActive ? "bold" : "normal" }}>{item.title}</span>
										{isNext && (
											<span
												style={{
													fontSize: "0.7rem",
													backgroundColor: "var(--secondary)",
													color: "black",
													padding: "2px 6px",
													borderRadius: "4px",
													fontWeight: "bold",
												}}
											>
												NEXT
											</span>
										)}
									</div>

									<div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
										<span style={{ opacity: 0.5, fontSize: "0.9rem" }}>
											{Math.floor(item.duration / 60)}:
											{(item.duration % 60).toString().padStart(2, "0")}
										</span>
										{!isActive && (
											<button
												onClick={() => triggerItem(item.id)}
												className="btn"
												style={{
													backgroundColor: "transparent",
													border: "1px solid var(--primary)",
													color: "var(--primary)",
													fontSize: "0.8rem",
													padding: "0.25rem 0.75rem",
													cursor: "pointer",
												}}
											>
												Trigger
											</button>
										)}
									</div>
								</div>
							);
						})}
					</div>
				</section>
				<style jsx>{`
					@media (max-width: 870px) {
						.controller-main {
							padding-bottom: 80px !important; /* Space for bottom nav */
						}
						.controller-active-item {
							flex-direction: column;
							gap: 1rem;
						}
						.controller-timer-controls {
							width: 100%;
							justify-content: space-between;
							margin-top: 1rem;
							border-top: 1px solid var(--border);
							padding-top: 1rem;
						}
						.timer-buttons {
							flex-direction: column !important;
							gap: 0.5rem;
						}
						.total-timer-display {
							flex-direction: column;
							gap: 1rem !important;
						}
						.total-timer-controls {
							justify-content: space-between !important;
						}
					}
				`}</style>
			</main>
		</div>
	);
}
