"use client";

import { useState, useEffect, useRef, type CSSProperties } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
	Maximize,
	Settings,
	List,
	Timer,
	X,
	Link as LinkIcon,
	Check,
	ArrowUp,
	ArrowDown,
	Presentation,
	Play,
	SkipForward,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ServiceNavigation from "./ServiceNavigation";
import { calculateTotalTimer } from "@/lib/totalTimer";

interface Item {
	id: number;
	title: string;
	description: string;
	duration: number;
	tech_audio: string;
	tech_video: string;
	tech_presenting: string;
	tech_lighting: string;
	calculatedTime?: Date;
	endTime?: Date;
}

interface Service {
	id: number;
	title: string;
	start_time: string;
	active_item_id?: number;
	started_at?: string;
	total_timer_mode?: string;
	total_timer_started_at?: string;
	total_timer_paused?: number | boolean;
	total_timer_duration?: number;
	total_timer_target_time?: string;
	total_timer_offset?: number;
}

interface VisibleColumns {
	audio: boolean;
	video: boolean;
	presenting: boolean;
	lighting: boolean;
}

type ViewMode = "default" | "current-only" | "presentation";

interface LayoutSettings {
	showSidebar: boolean;
	viewMode: ViewMode;
	visibleColumns: VisibleColumns;
	showNextItemDescription: boolean;
	currentItemHeight: number; // Percentage of screen height
	showCurrentItemDescription: boolean;
	showCountdown: boolean;
	showNextItemDuration: boolean;
	showGlobalTimer?: boolean;
	showTopBarSegmentTimer?: boolean;
	showTopBarNextItem?: boolean;
	showClock?: boolean;
	showNextItemButton?: boolean;
	fontSizeCurrentTitle: number;
	fontSizeCurrentDesc: number;
	fontSizeTimer: number;
	fontSizeNextTitle: number;
	fontSizeNextDesc: number;
	fontSizeNextDuration: number;
	fontSizeGlobalTimer?: number;
	fontSizeTopBarSegmentTimer?: number;
	fontSizeTopBarNextItem?: number;
	fontSizeClock?: number;
	fontSizeNextButton?: number;
}

export default function LiveDashboard({ serviceId }: { serviceId: string }) {
	const router = useRouter();
	const searchParams = useSearchParams();

	const [service, setService] = useState<Service | null>(null);
	const [items, setItems] = useState<Item[]>([]);
	const [currentTime, setCurrentTime] = useState(new Date());
	const [loading, setLoading] = useState(true);
	const [showSettings, setShowSettings] = useState(false);
	const [showCopyNotification, setShowCopyNotification] = useState(false);
	const [showSidebar, setShowSidebar] = useState(true);
	const [viewMode, setViewMode] = useState<ViewMode>("default");
	const [currentItemHeight, setCurrentItemHeight] = useState(60); // Percentage
	const [isDragging, setIsDragging] = useState(false);
	const [visibleColumns, setVisibleColumns] = useState<VisibleColumns>({
		audio: true,
		video: true,
		presenting: true,
		lighting: true,
	});
	const [showNextItemDescription, setShowNextItemDescription] = useState(true);
	const [showCurrentItemDescription, setShowCurrentItemDescription] = useState(true);
	const [showCountdown, setShowCountdown] = useState(true);
	const [showNextItemDuration, setShowNextItemDuration] = useState(true);
	const [showGlobalTimer, setShowGlobalTimer] = useState(false);
	const [showTopBarSegmentTimer, setShowTopBarSegmentTimer] = useState(false);
	const [showTopBarNextItem, setShowTopBarNextItem] = useState(false);
	const [showClock, setShowClock] = useState(true);
	const [showNextItemButton, setShowNextItemButton] = useState(false);
	const [advancingNextItem, setAdvancingNextItem] = useState(false);
	const [isFullscreen, setIsFullscreen] = useState(false);
	const [isTimerOnly, setIsTimerOnly] = useState(false);

	// Font size state variables (in rem)
	const [fontSizeCurrentTitle, setFontSizeCurrentTitle] = useState(4);
	const [fontSizeCurrentDesc, setFontSizeCurrentDesc] = useState(2);
	const [fontSizeTimer, setFontSizeTimer] = useState(6);
	const [fontSizeNextTitle, setFontSizeNextTitle] = useState(2.5);
	const [fontSizeNextDesc, setFontSizeNextDesc] = useState(1.25);
	const [fontSizeNextDuration, setFontSizeNextDuration] = useState(1.25);
	const [fontSizeGlobalTimer, setFontSizeGlobalTimer] = useState(1.5);
	const [fontSizeTopBarSegmentTimer, setFontSizeTopBarSegmentTimer] = useState(1.5);
	const [fontSizeTopBarNextItem, setFontSizeTopBarNextItem] = useState(1.15);
	const [fontSizeClock, setFontSizeClock] = useState(1.5);
	const [fontSizeNextButton, setFontSizeNextButton] = useState(1);
	const [activeTab, setActiveTab] = useState<"visibility" | "fonts" | "share">("visibility");
	const hasLoadedSettingsRef = useRef(false);

	// Helper functions for layout encoding/decoding
	const toBase64Url = (input: string) => btoa(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

	const fromBase64Url = (input: string) => {
		const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
		return atob(normalized);
	};

	const encodeLayoutSettings = (): string => {
		const settings: LayoutSettings = {
			showSidebar,
			viewMode,
			visibleColumns,
			showNextItemDescription,
			currentItemHeight,
			showCurrentItemDescription,
			showCountdown,
			showNextItemDuration,
			showGlobalTimer,
			showTopBarSegmentTimer,
			showTopBarNextItem,
			showClock,
			showNextItemButton,
			fontSizeCurrentTitle,
			fontSizeCurrentDesc,
			fontSizeTimer,
			fontSizeNextTitle,
			fontSizeNextDesc,
			fontSizeNextDuration,
			fontSizeGlobalTimer,
			fontSizeTopBarSegmentTimer,
			fontSizeTopBarNextItem,
			fontSizeClock,
			fontSizeNextButton,
		};
		return toBase64Url(JSON.stringify(settings));
	};

	const decodeLayoutSettings = (encoded: string): LayoutSettings | null => {
		try {
			return JSON.parse(fromBase64Url(encoded));
		} catch (e) {
			console.error("Failed to decode layout settings", e);
			return null;
		}
	};

	const generateShareableUrl = (): string => {
		const encoded = encodeLayoutSettings();
		const url = new URL(window.location.href);
		url.searchParams.set("layout", encoded);
		return url.toString();
	};

	const copyLayoutUrl = async () => {
		let url: string | null = null;
		try {
			url = generateShareableUrl();
			await navigator.clipboard.writeText(url);
			setShowCopyNotification(true);
			setTimeout(() => setShowCopyNotification(false), 2000);
		} catch (e) {
			console.error("Failed to copy URL", e);
			if (url) {
				window.prompt("Copy this link", url);
			}
		}
	};

	const toggleFullscreen = async () => {
		try {
			if (!isFullscreen) {
				// Enter fullscreen
				await document.documentElement.requestFullscreen();
				setIsFullscreen(true);
			} else {
				// Exit fullscreen
				if (document.fullscreenElement) {
					await document.exitFullscreen();
				}
				setIsFullscreen(false);
			}
		} catch (e) {
			console.error("Fullscreen error", e);
		}
	};

	const toggleTimerOnly = async () => {
		try {
			if (!isTimerOnly) {
				// Enter timer only mode
				if (!document.fullscreenElement) {
					await document.documentElement.requestFullscreen();
				}
				setIsTimerOnly(true);
				setIsFullscreen(true);
			} else {
				// Exit timer only mode
				if (document.fullscreenElement) {
					await document.exitFullscreen();
				}
				setIsTimerOnly(false);
				setIsFullscreen(false);
			}
		} catch (e) {
			console.error("Timer only mode error", e);
		}
	};

	const toggleViewMode = () => {
		if (viewMode === "default") {
			setViewMode("current-only");
		} else if (viewMode === "current-only") {
			setViewMode("presentation");
		} else {
			setViewMode("default");
		}
	};

	// Listen for fullscreen changes (e.g., user pressing ESC)
	useEffect(() => {
		const handleFullscreenChange = () => {
			setIsFullscreen(!!document.fullscreenElement);
		};

		document.addEventListener("fullscreenchange", handleFullscreenChange);
		return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
	}, []);

	// Load settings from URL params or localStorage on mount
	useEffect(() => {
		// Check if there's a layout parameter in the URL
		const layoutParam = searchParams.get("layout");

		if (layoutParam) {
			// URL parameter takes priority
			const layoutSettings = decodeLayoutSettings(layoutParam);
			if (layoutSettings) {
				setShowSidebar(layoutSettings.showSidebar);
				// Handle backward compatibility
				if (layoutSettings.viewMode) {
					setViewMode(layoutSettings.viewMode);
				} else if ("showNextItem" in layoutSettings) {
					// @ts-ignore - backward compatibility
					setViewMode(layoutSettings.showNextItem ? "default" : "current-only");
				}
				setVisibleColumns(layoutSettings.visibleColumns);
				setShowNextItemDescription(layoutSettings.showNextItemDescription);
				if (layoutSettings.currentItemHeight !== undefined) {
					setCurrentItemHeight(layoutSettings.currentItemHeight);
				}
				if (layoutSettings.showCurrentItemDescription !== undefined) {
					setShowCurrentItemDescription(layoutSettings.showCurrentItemDescription);
				}
				if (layoutSettings.showCountdown !== undefined) {
					setShowCountdown(layoutSettings.showCountdown);
				}
				if (layoutSettings.showNextItemDuration !== undefined) {
					setShowNextItemDuration(layoutSettings.showNextItemDuration);
				}
				setShowGlobalTimer(layoutSettings.showGlobalTimer ?? false);
				setShowTopBarSegmentTimer(layoutSettings.showTopBarSegmentTimer ?? false);
				setShowTopBarNextItem(layoutSettings.showTopBarNextItem ?? false);
				setShowClock(layoutSettings.showClock ?? true);
				setShowNextItemButton(layoutSettings.showNextItemButton ?? false);
				if (layoutSettings.fontSizeCurrentTitle !== undefined)
					setFontSizeCurrentTitle(layoutSettings.fontSizeCurrentTitle);
				if (layoutSettings.fontSizeCurrentDesc !== undefined)
					setFontSizeCurrentDesc(layoutSettings.fontSizeCurrentDesc);
				if (layoutSettings.fontSizeTimer !== undefined) setFontSizeTimer(layoutSettings.fontSizeTimer);
				if (layoutSettings.fontSizeNextTitle !== undefined)
					setFontSizeNextTitle(layoutSettings.fontSizeNextTitle);
				if (layoutSettings.fontSizeNextDesc !== undefined) setFontSizeNextDesc(layoutSettings.fontSizeNextDesc);
				if (layoutSettings.fontSizeNextDuration !== undefined)
					setFontSizeNextDuration(layoutSettings.fontSizeNextDuration);
				setFontSizeGlobalTimer(layoutSettings.fontSizeGlobalTimer ?? 1.5);
				setFontSizeTopBarSegmentTimer(layoutSettings.fontSizeTopBarSegmentTimer ?? 1.5);
				setFontSizeTopBarNextItem(layoutSettings.fontSizeTopBarNextItem ?? 1.15);
				setFontSizeClock(layoutSettings.fontSizeClock ?? 1.5);
				setFontSizeNextButton(layoutSettings.fontSizeNextButton ?? 1);
				hasLoadedSettingsRef.current = true;
				return; // Skip localStorage loading
			}
		}

		// Fall back to localStorage if no URL param or decoding failed
		const saved = localStorage.getItem("praisepath-live-columns");
		if (saved) {
			try {
				setVisibleColumns(JSON.parse(saved));
			} catch (e) {
				console.error("Failed to load settings", e);
			}
		}

		const savedDesc = localStorage.getItem("praisepath-live-next-description");
		if (savedDesc !== null) {
			try {
				setShowNextItemDescription(JSON.parse(savedDesc));
			} catch (e) {
				console.error("Failed to load description setting", e);
			}
		}

		let hasExtraFonts = false;
		const savedExtra = localStorage.getItem("praisepath-live-extra-settings");
		if (savedExtra) {
			try {
				const parsed = JSON.parse(savedExtra);
				if (parsed.showGlobalTimer !== undefined) setShowGlobalTimer(parsed.showGlobalTimer);
				if (parsed.showTopBarSegmentTimer !== undefined)
					setShowTopBarSegmentTimer(parsed.showTopBarSegmentTimer);
				if (parsed.showTopBarNextItem !== undefined) setShowTopBarNextItem(parsed.showTopBarNextItem);
				if (parsed.showClock !== undefined) setShowClock(parsed.showClock);
				if (parsed.showNextItemButton !== undefined) setShowNextItemButton(parsed.showNextItemButton);
				if (parsed.fontSizeGlobalTimer !== undefined) {
					setFontSizeGlobalTimer(parsed.fontSizeGlobalTimer);
					hasExtraFonts = true;
				}
				if (parsed.fontSizeTopBarSegmentTimer !== undefined) {
					setFontSizeTopBarSegmentTimer(parsed.fontSizeTopBarSegmentTimer);
					hasExtraFonts = true;
				}
				if (parsed.fontSizeTopBarNextItem !== undefined) {
					setFontSizeTopBarNextItem(parsed.fontSizeTopBarNextItem);
					hasExtraFonts = true;
				}
				if (parsed.fontSizeClock !== undefined) {
					setFontSizeClock(parsed.fontSizeClock);
					hasExtraFonts = true;
				}
				if (parsed.fontSizeNextButton !== undefined) {
					setFontSizeNextButton(parsed.fontSizeNextButton);
					hasExtraFonts = true;
				}
			} catch (e) {
				console.error("Failed to load extra live settings", e);
			}
		}

		// Auto-hide sidebar and set smaller fonts on mobile
		if (window.innerWidth <= 768) {
			setShowSidebar(false);
			setFontSizeCurrentTitle(2.5);
			setFontSizeCurrentDesc(1.25);
			setFontSizeTimer(4);
			setFontSizeNextTitle(1.5);
			setFontSizeNextDesc(1);
			setFontSizeNextDuration(1);
			if (!hasExtraFonts) {
				setFontSizeGlobalTimer(1.1);
				setFontSizeTopBarSegmentTimer(1.1);
				setFontSizeTopBarNextItem(0.95);
				setFontSizeClock(1.1);
				setFontSizeNextButton(0.9);
			}
		}
		hasLoadedSettingsRef.current = true;
	}, [searchParams]);

	// Save settings to localStorage when they change
	useEffect(() => {
		localStorage.setItem("praisepath-live-columns", JSON.stringify(visibleColumns));
	}, [visibleColumns]);

	useEffect(() => {
		localStorage.setItem("praisepath-live-next-description", JSON.stringify(showNextItemDescription));
	}, [showNextItemDescription]);

	useEffect(() => {
		if (!hasLoadedSettingsRef.current) return;
		localStorage.setItem(
			"praisepath-live-extra-settings",
			JSON.stringify({
				showGlobalTimer,
				showTopBarSegmentTimer,
				showTopBarNextItem,
				showClock,
				showNextItemButton,
				fontSizeGlobalTimer,
				fontSizeTopBarSegmentTimer,
				fontSizeTopBarNextItem,
				fontSizeClock,
				fontSizeNextButton,
			})
		);
	}, [
		showGlobalTimer,
		showTopBarSegmentTimer,
		showTopBarNextItem,
		showClock,
		showNextItemButton,
		fontSizeGlobalTimer,
		fontSizeTopBarSegmentTimer,
		fontSizeTopBarNextItem,
		fontSizeClock,
		fontSizeNextButton,
	]);

	useEffect(() => {
		fetchData();
		const interval = setInterval(fetchData, 1000); // Poll faster for live updates
		const timer = setInterval(() => setCurrentTime(new Date()), 200); // Smooth timer
		return () => {
			clearInterval(interval);
			clearInterval(timer);
		};
	}, [serviceId]);

	const fetchData = async () => {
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
			}
		} catch (error) {
			console.error("Error fetching data", error);
		} finally {
			setLoading(false);
		}
	};

	// Calculate schedule
	const getSchedule = () => {
		if (!service) return [];
		return items; // Just return items, we rely on active_item_id now
	};

	const schedule = getSchedule();

	// Find current and next item
	let currentItem: Item | undefined;
	let nextItem: Item | undefined;

	if (service?.active_item_id) {
		currentItem = items.find((i) => i.id === service.active_item_id);
		if (currentItem && service.started_at) {
			// Calculate times based on when it was started
			const start = new Date(service.started_at);
			const end = new Date(start.getTime() + currentItem.duration * 1000);
			currentItem = { ...currentItem, calculatedTime: start, endTime: end };

			// Next item is the one after current in the list
			const currentIndex = items.findIndex((i) => i.id === service.active_item_id);
			if (currentIndex !== -1 && currentIndex < items.length - 1) {
				nextItem = items[currentIndex + 1];
			}
		}
	} else {
		// Fallback or "Waiting" state
		// If nothing is active, maybe show the first item as "Next"
		if (items.length > 0) {
			nextItem = items[0];
		}
	}

	// Timer logic
	let timerDisplay = "00:00";
	let timerColor = "var(--on-background)";
	let timerLabel = "";

	if (currentItem && currentItem.endTime) {
		const diff = (currentItem.endTime.getTime() - currentTime.getTime()) / 1000;
		const absDiff = Math.abs(diff);
		const mins = Math.floor(absDiff / 60);
		const secs = Math.floor(absDiff % 60);

		const sign = diff < 0 ? "-" : "";
		timerDisplay = `${sign}${mins}:${secs.toString().padStart(2, "0")}`;

		timerLabel = diff < 0 ? "Overtime" : "Remaining";

		if (diff < 0) {
			timerColor = "var(--error)"; // Red if overtime
		} else if (diff < 60) {
			timerColor = "var(--warning)"; // Orange/Yellow if < 1 min
		}
	} else if (nextItem) {
		timerLabel = "Ready";
		timerDisplay = "--:--";
	}

	const totalTimerResult = calculateTotalTimer({
		mode: service?.total_timer_mode,
		duration: service?.total_timer_duration,
		targetTime: service?.total_timer_target_time,
		offset: service?.total_timer_offset,
		paused: service?.total_timer_paused,
		startedAt: service?.total_timer_started_at,
		now: currentTime,
	});
	const isTotalTimerPaused =
		(service?.total_timer_paused === 1 || service?.total_timer_paused === true) &&
		Boolean(service?.total_timer_started_at);

	const handleStartNextItem = async () => {
		if (!nextItem || advancingNextItem) return;
		setAdvancingNextItem(true);
		try {
			const res = await fetch(`/api/services/${serviceId}/control`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action: "start_item", itemId: nextItem.id }),
			});
			if (res.ok) {
				await fetchData();
			}
		} catch (error) {
			console.error("Error advancing to next item", error);
		} finally {
			setAdvancingNextItem(false);
		}
	};

	const resetSettings = () => {
		setVisibleColumns({
			audio: true,
			video: true,
			presenting: true,
			lighting: true,
		});
		setShowNextItemDescription(true);
		setShowCurrentItemDescription(true);
		setShowCountdown(true);
		setShowNextItemDuration(true);
		setShowGlobalTimer(false);
		setShowTopBarSegmentTimer(false);
		setShowTopBarNextItem(false);
		setShowClock(true);
		setShowNextItemButton(false);

		// Reset font sizes (check for mobile)
		if (window.innerWidth <= 768) {
			setFontSizeCurrentTitle(2.5);
			setFontSizeCurrentDesc(1.25);
			setFontSizeTimer(4);
			setFontSizeNextTitle(1.5);
			setFontSizeNextDesc(1);
			setFontSizeNextDuration(1);
			setFontSizeGlobalTimer(1.1);
			setFontSizeTopBarSegmentTimer(1.1);
			setFontSizeTopBarNextItem(0.95);
			setFontSizeClock(1.1);
			setFontSizeNextButton(0.9);
		} else {
			setFontSizeCurrentTitle(4);
			setFontSizeCurrentDesc(2);
			setFontSizeTimer(6);
			setFontSizeNextTitle(2.5);
			setFontSizeNextDesc(1.25);
			setFontSizeNextDuration(1.25);
			setFontSizeGlobalTimer(1.5);
			setFontSizeTopBarSegmentTimer(1.5);
			setFontSizeTopBarNextItem(1.15);
			setFontSizeClock(1.5);
			setFontSizeNextButton(1);
		}
	};

	// Handle dragging to resize sections
	const handleMouseDown = () => {
		setIsDragging(true);
	};

	const handleMouseMove = (e: MouseEvent) => {
		if (!isDragging) return;

		const mainContent = document.querySelector("main");
		if (!mainContent) return;

		const rect = mainContent.getBoundingClientRect();
		const y = e.clientY - rect.top;
		const percentage = (y / rect.height) * 100;

		// Constrain between 20% and 80%
		const constrainedPercentage = Math.max(20, Math.min(80, percentage));
		setCurrentItemHeight(constrainedPercentage);
	};

	const handleMouseUp = () => {
		setIsDragging(false);
	};

	// Add/remove mouse event listeners for dragging
	useEffect(() => {
		if (isDragging) {
			window.addEventListener("mousemove", handleMouseMove as any);
			window.addEventListener("mouseup", handleMouseUp);
		} else {
			window.removeEventListener("mousemove", handleMouseMove as any);
			window.removeEventListener("mouseup", handleMouseUp);
		}

		return () => {
			window.removeEventListener("mousemove", handleMouseMove as any);
			window.removeEventListener("mouseup", handleMouseUp);
		};
	}, [isDragging]);

	const renderTechnicalInfo = (item: Item | undefined) => {
		if (!item) return null;

		const techFields = [
			{ key: "audio", label: "Audio", value: item.tech_audio, visible: visibleColumns.audio },
			{ key: "video", label: "Video", value: item.tech_video, visible: visibleColumns.video },
			{ key: "presenting", label: "Presenting", value: item.tech_presenting, visible: visibleColumns.presenting },
			{ key: "lighting", label: "Lighting", value: item.tech_lighting, visible: visibleColumns.lighting },
		].filter((f) => f.visible && f.value);

		if (techFields.length === 0) return null;

		return (
			<div
				style={{
					marginTop: "2rem",
					display: "flex",
					gap: "1rem",
					width: "100%",
					justifyContent: "space-between",
					alignItems: "flex-start", // Ensure items align at the top
				}}
			>
				{techFields.map((field) => (
					<div
						key={field.key}
						style={{
							flex: 1,
							backgroundColor: "rgba(255, 255, 255, 0.05)",
							padding: "0.5rem 1rem",
							borderRadius: "8px",
							border: "1px solid rgba(255, 255, 255, 0.1)",
							minWidth: 0, // Allows flex items to shrink below content size if needed
						}}
					>
						<div
							style={{
								fontSize: "0.75rem",
								opacity: 0.6,
								textTransform: "uppercase",
								letterSpacing: "1px",
								wordWrap: "break-word",
							}}
						>
							{field.label}
						</div>
						<div style={{ fontSize: "1rem", marginTop: "0.25rem", wordWrap: "break-word" }}>
							{field.value}
						</div>
					</div>
				))}
			</div>
		);
	};

	const renderNextItemButton = () => {
		if (!showNextItemButton || !nextItem) return null;

		return (
			<button
				onClick={handleStartNextItem}
				disabled={advancingNextItem}
				style={{
					display: "inline-flex",
					alignItems: "center",
					gap: "0.5rem",
					padding: "0.5rem 1rem",
					minHeight: "40px",
					borderRadius: "8px",
					border: "none",
					backgroundColor: "var(--secondary)",
					color: "#000",
					fontWeight: "bold",
					fontSize: `${fontSizeNextButton}rem`,
					cursor: advancingNextItem ? "wait" : "pointer",
					opacity: advancingNextItem ? 0.7 : 1,
					whiteSpace: "nowrap",
					flexShrink: 0,
				}}
				title={currentItem ? `Start next: ${nextItem.title}` : `Start first: ${nextItem.title}`}
			>
				{currentItem ? <SkipForward size={18} /> : <Play size={18} />}
				<span>{currentItem ? "Next Item" : "Start First Item"}</span>
			</button>
		);
	};

	const renderNextItemSection = (extraStyle: CSSProperties) => {
		const hasButton = showNextItemButton && Boolean(nextItem);
		return (
			<section
				style={{
					backgroundColor: "#121212",
					borderRadius: "16px",
					padding: "1.5rem",
					display: "flex",
					flexDirection: "column",
					justifyContent: "flex-start",
					alignItems: "center",
					border: "1px solid #333",
					overflow: "auto",
					...extraStyle,
				}}
			>
				<div
					style={{
						width: "100%",
						display: "flex",
						alignItems: "center",
						justifyContent: hasButton ? "space-between" : "center",
						gap: "0.75rem",
						flexWrap: "wrap",
						marginBottom: "0.75rem",
					}}
				>
					<h2
						style={{
							color: "var(--secondary)",
							textTransform: "uppercase",
							letterSpacing: "2px",
							fontSize: "1.2rem",
							margin: 0,
						}}
					>
						Next Item
					</h2>
					{renderNextItemButton()}
				</div>
				{nextItem ? (
					<>
						<div
							style={{
								fontSize: `${fontSizeNextTitle}rem`,
								fontWeight: "bold",
								textAlign: "center",
								lineHeight: 1.2,
								wordWrap: "break-word",
								overflowWrap: "break-word",
								maxWidth: "100%",
							}}
						>
							{nextItem.title}
						</div>
						{showNextItemDescription && (
							<div
								style={{
									fontSize: `${fontSizeNextDesc}rem`,
									opacity: 0.7,
									marginTop: "0.75rem",
									textAlign: "center",
									wordWrap: "break-word",
									overflowWrap: "break-word",
									maxWidth: "100%",
								}}
							>
								<ReactMarkdown
									remarkPlugins={[remarkGfm]}
									components={{
										p: (props) => <p style={{ margin: 0 }} {...props} />,
										ul: (props) => (
											<ul
												style={{
													margin: "0.5rem 0 0",
													paddingLeft: "1.25rem",
													textAlign: "left",
												}}
												{...props}
											/>
										),
										ol: (props) => (
											<ol
												style={{
													margin: "0.5rem 0 0",
													paddingLeft: "1.25rem",
													textAlign: "left",
												}}
												{...props}
											/>
										),
										li: (props) => <li style={{ marginBottom: "0.25rem" }} {...props} />,
										strong: (props) => <strong style={{ fontWeight: 700 }} {...props} />,
									}}
								>
									{nextItem.description || ""}
								</ReactMarkdown>
							</div>
						)}
						{showNextItemDuration && (
							<div
								style={{
									marginTop: "1.5rem",
									fontSize: `${fontSizeNextDuration}rem`,
									opacity: 0.5,
								}}
							>
								Duration: {Math.floor(nextItem.duration / 60)}:
								{(nextItem.duration % 60).toString().padStart(2, "0")}
							</div>
						)}
						{renderTechnicalInfo(nextItem)}
					</>
				) : (
					<div style={{ fontSize: "1.5rem", opacity: 0.5 }}>End of Service</div>
				)}
			</section>
		);
	};

	const renderFullscreenClockBar = (className?: string, extraStyle?: CSSProperties) => (
		<div
			className={className ? `fullscreen-clock-bar ${className}` : "fullscreen-clock-bar"}
			style={{
				alignItems: "center",
				justifyContent: "space-between",
				gap: "0.75rem",
				backgroundColor: "#161616",
				border: "1px solid rgba(255, 255, 255, 0.12)",
				flexShrink: 0,
				...extraStyle,
			}}
		>
			<div
				style={{
					fontSize: `${fontSizeClock}rem`,
					fontFamily: "monospace",
					fontWeight: "bold",
					lineHeight: 1.1,
				}}
			>
				{currentTime.toLocaleTimeString()}
			</div>
			<button
				onClick={toggleFullscreen}
				style={{
					background: "rgba(255, 255, 255, 0.1)",
					border: "1px solid rgba(255, 255, 255, 0.2)",
					borderRadius: "8px",
					padding: "0.4rem 0.65rem",
					color: "white",
					cursor: "pointer",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					flexShrink: 0,
				}}
				title="Exit fullscreen"
			>
				<X size={20} />
			</button>
		</div>
	);

	const hasExtendedTopBar = showGlobalTimer || showTopBarSegmentTimer || showTopBarNextItem;

	if (loading) return <div className="container">Loading...</div>;
	if (!service) return <div className="container">Service not found</div>;

	return (
		<div
			className={!isFullscreen && !isTimerOnly ? "live-dashboard-with-mobile-nav" : undefined}
			style={{
				height: "100dvh",
				width: "100vw",
				display: "flex",
				flexDirection: "column",
				padding: isFullscreen ? "0" : "1rem",
				paddingBottom: isFullscreen ? "0" : "1rem",
				backgroundColor: "black",
				overflow: "hidden",
			}}
		>
			{!isFullscreen && (
				<>
					{/* Desktop Header */}
					<header
						className="desktop-only"
						style={{
							display: "flex",
							justifyContent: "space-between",
							marginBottom: "1rem",
							alignItems: "center",
							flexShrink: 0,
						}}
					>
						<div>
							<div style={{ marginBottom: "1rem" }}>
								<ServiceNavigation serviceId={serviceId} mode="live" />
							</div>
							<div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{service.title}</div>
						</div>
						<div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
							{!hasExtendedTopBar && showClock && (
								<div
									style={{
										fontSize: `${fontSizeClock}rem`,
										fontFamily: "monospace",
										fontWeight: "bold",
										lineHeight: 1.1,
									}}
								>
									{currentTime.toLocaleTimeString()}
								</div>
							)}
							<button
								onClick={toggleFullscreen}
								style={{
									background: "rgba(255, 255, 255, 0.1)",
									border: "1px solid rgba(255, 255, 255, 0.2)",
									borderRadius: "8px",
									padding: "0.5rem 1rem",
									color: "white",
									cursor: "pointer",
									fontSize: "1.5rem",
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
								}}
								title="Enter fullscreen"
							>
								<Maximize size={24} />
							</button>
							<button
								onClick={toggleTimerOnly}
								style={{
									background: "rgba(255, 255, 255, 0.1)",
									border: "1px solid rgba(255, 255, 255, 0.2)",
									borderRadius: "8px",
									padding: "0.5rem 1rem",
									color: "white",
									cursor: "pointer",
									fontSize: "1.5rem",
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
								}}
								title="Timer only mode"
							>
								<Timer size={24} />
							</button>
							<button
								onClick={toggleViewMode}
								style={{
									background:
										viewMode !== "default"
											? "rgba(255, 255, 255, 0.2)"
											: "rgba(255, 255, 255, 0.1)",
									border: "1px solid rgba(255, 255, 255, 0.2)",
									borderRadius: "8px",
									padding: "0.5rem 1rem",
									color: "white",
									cursor: "pointer",
									fontSize: "1.5rem",
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
								}}
								title={
									viewMode === "default"
										? "Current: Default view"
										: viewMode === "current-only"
										? "Current: Current only"
										: "Current: Presentation mode"
								}
							>
								{viewMode === "default" ? (
									<ArrowUp size={24} />
								) : viewMode === "current-only" ? (
									<ArrowDown size={24} />
								) : (
									<Presentation size={24} />
								)}
							</button>
							<button
								onClick={() => setShowSidebar(!showSidebar)}
								style={{
									background: showSidebar ? "rgba(255, 255, 255, 0.2)" : "rgba(255, 255, 255, 0.1)",
									border: "1px solid rgba(255, 255, 255, 0.2)",
									borderRadius: "8px",
									padding: "0.5rem 1rem",
									color: "white",
									cursor: "pointer",
									fontSize: "1.5rem",
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
								}}
								title="Toggle upcoming items"
							>
								<List size={24} />
							</button>
							<button
								onClick={() => setShowSettings(!showSettings)}
								style={{
									background: "rgba(255, 255, 255, 0.1)",
									border: "1px solid rgba(255, 255, 255, 0.2)",
									borderRadius: "8px",
									padding: "0.5rem 1rem",
									color: "white",
									cursor: "pointer",
									fontSize: "1.5rem",
									display: "flex",
									alignItems: "center",
									gap: "0.5rem",
								}}
								title="Display settings"
							>
								<Settings size={24} />
							</button>
						</div>
					</header>

					{/* Mobile Header */}
					<header
						className="mobile-only"
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							marginBottom: "1rem",
							flexShrink: 0,
						}}
					>
						<div style={{ display: "flex", flexDirection: "column" }}>
							<div style={{ fontSize: "1.2rem", fontWeight: "bold" }}>{service.title}</div>
							{!hasExtendedTopBar && showClock && (
								<div
									style={{
										fontSize: `${fontSizeClock}rem`,
										fontFamily: "monospace",
										opacity: 0.75,
										lineHeight: 1.2,
									}}
								>
									{currentTime.toLocaleTimeString()}
								</div>
							)}
						</div>
						<button
							onClick={() => setShowSidebar(true)}
							style={{
								background: "rgba(255, 255, 255, 0.1)",
								border: "1px solid rgba(255, 255, 255, 0.2)",
								borderRadius: "8px",
								padding: "0.5rem",
								color: "white",
								cursor: "pointer",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
							}}
						>
							<List size={24} />
						</button>
					</header>
					<div className="mobile-only" style={{ flexShrink: 0 }}>
						<ServiceNavigation serviceId={serviceId} mode="live" />
					</div>
				</>
			)}

			{isTimerOnly ? (
				<div
					style={{
						position: "fixed",
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						backgroundColor: "#000",
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
						zIndex: 2000,
					}}
				>
					<button
						onClick={toggleTimerOnly}
						style={{
							position: "fixed",
							top: "1rem",
							right: "1rem",
							background: "rgba(255, 255, 255, 0.1)",
							border: "1px solid rgba(255, 255, 255, 0.2)",
							borderRadius: "8px",
							padding: "0.5rem 1rem",
							color: "white",
							cursor: "pointer",
							fontSize: "1.5rem",
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							zIndex: 2001,
						}}
						title="Exit timer only mode"
					>
						<X size={24} />
					</button>
					{currentItem && showCountdown ? (
						<>
							<div
								style={{
									fontSize: "25vw",
									fontWeight: "bold",
									fontFamily: "monospace",
									color: timerColor,
									lineHeight: 1,
								}}
							>
								{timerDisplay}
							</div>
							<div
								style={{
									opacity: 0.5,
									fontSize: "3vw",
									marginTop: "2rem",
								}}
							>
								{timerLabel}
							</div>
						</>
					) : (
						<div style={{ fontSize: "5vw", opacity: 0.5 }}>No active timer</div>
					)}
				</div>
			) : (
				<>
					{isFullscreen && !hasExtendedTopBar && !showClock && (
						<button
							onClick={toggleFullscreen}
							style={{
								position: "fixed",
								top: "1rem",
								right: "1rem",
								background: "rgba(255, 255, 255, 0.1)",
								border: "1px solid rgba(255, 255, 255, 0.2)",
								borderRadius: "8px",
								padding: "0.5rem 0.75rem",
								color: "white",
								cursor: "pointer",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								zIndex: 2100,
							}}
							title="Exit fullscreen"
						>
							<X size={24} />
						</button>
					)}

					{isFullscreen &&
						!hasExtendedTopBar &&
						showClock &&
						renderFullscreenClockBar(showSidebar ? "fullscreen-mobile-clock-topbar" : undefined, {
							borderRadius: "12px",
							padding: "0.45rem 0.85rem",
							margin: "0.6rem 0.75rem 0.5rem 0.75rem",
						})}

					{hasExtendedTopBar && (
						<div
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "space-between",
								gap: "0.65rem 1.25rem",
								flexWrap: "wrap",
								backgroundColor: "#161616",
								border: "1px solid rgba(255, 255, 255, 0.12)",
								borderRadius: "12px",
								padding: "0.45rem 0.85rem",
								margin: isFullscreen ? "0.6rem 0.75rem 0.5rem 0.75rem" : "0 0 0.65rem 0",
								flexShrink: 0,
							}}
						>
							<div
								style={{
									display: "flex",
									alignItems: "center",
									gap: "0.65rem 1.5rem",
									flexWrap: "wrap",
									minWidth: 0,
									flex: 1,
								}}
							>
								{showGlobalTimer && (
									<div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", flexWrap: "wrap" }}>
										<span
											style={{
												fontSize: "0.7rem",
												textTransform: "uppercase",
												letterSpacing: "1px",
												opacity: 0.65,
											}}
										>
											Global
										</span>
										<span
											style={{
												fontSize: `${fontSizeGlobalTimer}rem`,
												fontFamily: "monospace",
												fontWeight: "bold",
												lineHeight: 1.1,
												color: totalTimerResult.isOvertime
													? "var(--error)"
													: "var(--secondary)",
											}}
										>
											{totalTimerResult.display}
										</span>
										{isTotalTimerPaused && (
											<span
												style={{
													fontSize: "0.7rem",
													opacity: 0.6,
													textTransform: "uppercase",
												}}
											>
												Paused
											</span>
										)}
									</div>
								)}
								{showTopBarSegmentTimer && (
									<div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", flexWrap: "wrap" }}>
										<span
											style={{
												fontSize: "0.7rem",
												textTransform: "uppercase",
												letterSpacing: "1px",
												opacity: 0.65,
											}}
										>
											Segment
										</span>
										<span
											style={{
												fontSize: `${fontSizeTopBarSegmentTimer}rem`,
												fontFamily: "monospace",
												fontWeight: "bold",
												lineHeight: 1.1,
												color: timerColor,
											}}
										>
											{timerDisplay}
										</span>
									</div>
								)}
								{showTopBarNextItem && (
									<div
										style={{
											display: "flex",
											alignItems: "center",
											gap: "0.6rem",
											minWidth: 0,
											flexWrap: "wrap",
										}}
									>
										<span
											style={{
												fontSize: "0.7rem",
												textTransform: "uppercase",
												letterSpacing: "1px",
												opacity: 0.65,
											}}
										>
											Next
										</span>
										<span
											style={{
												fontSize: `${fontSizeTopBarNextItem}rem`,
												fontWeight: 600,
												lineHeight: 1.2,
												wordBreak: "break-word",
											}}
										>
											{nextItem ? nextItem.title : "End of Service"}
										</span>
										{viewMode === "current-only" && renderNextItemButton()}
									</div>
								)}
							</div>
							{(showClock || isFullscreen) && (
								<div
									style={{
										display: "flex",
										alignItems: "center",
										gap: "0.75rem",
										marginLeft: "auto",
										flexShrink: 0,
									}}
								>
									{showClock && (
										<div
											style={{
												fontSize: `${fontSizeClock}rem`,
												fontFamily: "monospace",
												fontWeight: "bold",
												lineHeight: 1.1,
											}}
										>
											{currentTime.toLocaleTimeString()}
										</div>
									)}
									{isFullscreen && (
										<button
											onClick={toggleFullscreen}
											style={{
												background: "rgba(255, 255, 255, 0.1)",
												border: "1px solid rgba(255, 255, 255, 0.2)",
												borderRadius: "8px",
												padding: "0.4rem 0.6rem",
												color: "white",
												cursor: "pointer",
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
											}}
											title="Exit fullscreen"
										>
											<X size={20} />
										</button>
									)}
								</div>
							)}
						</div>
					)}

					<main
						style={{ flex: 1, display: "flex", gap: "2rem", overflow: "hidden", minHeight: 0 }}
						className="live-dashboard-main"
					>
						{/* Main content area */}
						<div
							style={{
								flex: 1,
								display: "flex",
								flexDirection: "column",
								gap: 0,
								minWidth: 0,
								height: "100%",
							}}
							className="live-content-area"
						>
							{/* Current Item - Dynamic height */}
							<section
								style={{
									flex: viewMode === "current-only" ? "1 1 auto" : `0 0 ${currentItemHeight}%`,
									backgroundColor: "#1e1e1e",
									borderRadius: "16px",
									padding: "2rem",
									display: "flex",
									flexDirection: "column",
									justifyContent: "flex-start",
									alignItems: "center",
									border: "2px solid var(--primary)",
									overflow: "auto",
									height: viewMode === "current-only" ? "100%" : `${currentItemHeight}%`,
								}}
							>
								{(() => {
									const hasCurrentHeaderNextBtn =
										viewMode === "current-only" &&
										!showTopBarNextItem &&
										showNextItemButton &&
										Boolean(nextItem);

									return (
										<div
											style={{
												width: "100%",
												display: "flex",
												alignItems: "center",
												justifyContent: hasCurrentHeaderNextBtn ? "space-between" : "center",
												gap: "0.75rem",
												flexWrap: "wrap",
												marginBottom: "1rem",
											}}
										>
											<h2
												style={{
													color: "var(--primary)",
													margin: 0,
													textTransform: "uppercase",
													letterSpacing: "2px",
													fontSize: "1.2rem",
												}}
											>
												Current Item
											</h2>
											{hasCurrentHeaderNextBtn && renderNextItemButton()}
										</div>
									);
								})()}
								{currentItem ? (
									<>
										<div
											style={{
												fontSize: `${fontSizeCurrentTitle}rem`,
												fontWeight: "bold",
												textAlign: "center",
												lineHeight: 1.2,
												wordWrap: "break-word",
												overflowWrap: "break-word",
												maxWidth: "100%",
											}}
										>
											{currentItem.title}
										</div>
										{showCurrentItemDescription && (
											<div
												style={{
													fontSize: `${fontSizeCurrentDesc}rem`,
													opacity: 0.7,
													marginTop: "1rem",
													textAlign: "center",
													wordWrap: "break-word",
													overflowWrap: "break-word",
													maxWidth: "100%",
												}}
											>
												<ReactMarkdown
													remarkPlugins={[remarkGfm]}
													components={{
														p: (props) => <p style={{ margin: 0 }} {...props} />,
														ul: (props) => (
															<ul
																style={{
																	margin: "0.5rem 0 0",
																	paddingLeft: "1.25rem",
																	textAlign: "left",
																}}
																{...props}
															/>
														),
														ol: (props) => (
															<ol
																style={{
																	margin: "0.5rem 0 0",
																	paddingLeft: "1.25rem",
																	textAlign: "left",
																}}
																{...props}
															/>
														),
														li: (props) => (
															<li style={{ marginBottom: "0.25rem" }} {...props} />
														),
														strong: (props) => (
															<strong style={{ fontWeight: 700 }} {...props} />
														),
													}}
												>
													{currentItem.description || ""}
												</ReactMarkdown>
											</div>
										)}
										{showCountdown && viewMode !== "presentation" && (
											<>
												<div
													style={{
														marginTop: "3rem",
														fontSize: `${fontSizeTimer}rem`,
														fontWeight: "bold",
														fontFamily: "monospace",
														color: timerColor,
													}}
												>
													{timerDisplay}
												</div>
												<div style={{ opacity: 0.5, fontSize: "1.2rem" }}>{timerLabel}</div>
											</>
										)}
										{renderTechnicalInfo(currentItem)}
									</>
								) : (
									<div style={{ fontSize: "2rem", opacity: 0.5 }}>No item in progress</div>
								)}
							</section>

							{/* Draggable divider - for default and presentation modes */}
							{(viewMode === "default" || viewMode === "presentation") && (
								<div
									onMouseDown={handleMouseDown}
									style={{
										height: "8px",
										cursor: "ns-resize",
										backgroundColor: isDragging ? "var(--primary)" : "rgba(255, 255, 255, 0.1)",
										transition: isDragging ? "none" : "background-color 0.2s",
										position: "relative",
										zIndex: 10,
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										flexShrink: 0,
									}}
								>
									<div
										style={{
											width: "40px",
											height: "4px",
											borderRadius: "2px",
											backgroundColor: "rgba(255, 255, 255, 0.3)",
										}}
									/>
								</div>
							)}

							{/* For presentation mode: horizontal layout with timer and next item */}
							{viewMode === "presentation" && (
								<div
									style={{
										flex: `0 0 calc(${100 - currentItemHeight}% - 8px)`,
										display: "flex",
										gap: "1rem",
										height: `calc(${100 - currentItemHeight}% - 8px)`,
									}}
								>
									{/* Timer Box */}
									{currentItem && showCountdown && (
										<section
											style={{
												flex: 1,
												backgroundColor: "#1e1e1e",
												borderRadius: "16px",
												padding: "1.5rem",
												display: "flex",
												flexDirection: "column",
												justifyContent: "center",
												alignItems: "center",
												border: "2px solid var(--warning)",
												overflow: "auto",
											}}
										>
											<h2
												style={{
													color: "var(--warning)",
													marginBottom: "1rem",
													textTransform: "uppercase",
													letterSpacing: "2px",
													fontSize: "1.2rem",
												}}
											>
												Timer
											</h2>
											<div
												style={{
													fontSize: `${fontSizeTimer}rem`,
													fontWeight: "bold",
													fontFamily: "monospace",
													color: timerColor,
												}}
											>
												{timerDisplay}
											</div>
											<div style={{ opacity: 0.5, fontSize: "1.2rem", marginTop: "0.5rem" }}>
												{timerLabel}
											</div>
										</section>
									)}

									{/* Next Item Box */}
									{renderNextItemSection({ flex: 1 })}
								</div>
							)}

							{/* Next Item - Default mode vertical layout */}
							{viewMode === "default" &&
								renderNextItemSection({
									flex: `0 0 calc(${100 - currentItemHeight}% - 8px)`,
									height: `calc(${100 - currentItemHeight}% - 8px)`,
								})}
						</div>

						{/* Right Sidebar Column */}
						<div
							className="sidebar-column"
							style={{
								width: "350px",
								display: showSidebar ? "flex" : "none",
								flexDirection: "column",
								gap: "1rem",
								minHeight: 0,
							}}
						>
							{isFullscreen &&
								!hasExtendedTopBar &&
								showClock &&
								showSidebar &&
								renderFullscreenClockBar("fullscreen-sidebar-clock-bar", {
									borderRadius: "16px",
									padding: "0.75rem 1.25rem",
								})}

							{/* Right Sidebar - Upcoming Items */}
							<aside
								className={`upcoming-sidebar ${showSidebar ? "visible" : ""}`}
								style={{
									flex: 1,
									minHeight: 0,
									width: "100%",
									backgroundColor: "#1a1a1a",
									borderRadius: "16px",
									padding: "1.5rem",
									display: showSidebar ? "flex" : "none",
									flexDirection: "column",
									border: "1px solid rgba(255, 255, 255, 0.1)",
									overflow: "hidden",
								}}
							>
							<div
								className="mobile-only"
								style={{
									display: "flex",
									flexDirection: "column",
									gap: "1rem",
									marginBottom: "1.5rem",
									borderBottom: "1px solid rgba(255,255,255,0.1)",
									paddingBottom: "1rem",
								}}
							>
								<div
									style={{
										display: "flex",
										justifyContent: "flex-end",
										alignItems: "center",
										marginBottom: "0.5rem",
									}}
								>
									<button
										onClick={() => setShowSidebar(false)}
										style={{
											background: "none",
											border: "none",
											color: "white",
											padding: "0.5rem",
										}}
									>
										<X size={24} />
									</button>
								</div>
								<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
									<button
										onClick={() => {
											toggleFullscreen();
											setShowSidebar(false);
										}}
										className="btn"
										style={{
											display: "flex",
											alignItems: "center",
											gap: "0.5rem",
											justifyContent: "center",
											fontSize: "0.9rem",
										}}
									>
										<Maximize size={18} /> Fullscreen
									</button>
									<button
										onClick={() => {
											toggleTimerOnly();
											setShowSidebar(false);
										}}
										className="btn"
										style={{
											display: "flex",
											alignItems: "center",
											gap: "0.5rem",
											justifyContent: "center",
											fontSize: "0.9rem",
										}}
									>
										<Timer size={18} /> Timer Only
									</button>
									<button
										onClick={() => {
											toggleViewMode();
											setShowSidebar(false);
										}}
										className="btn"
										style={{
											display: "flex",
											alignItems: "center",
											gap: "0.5rem",
											justifyContent: "center",
											fontSize: "0.9rem",
										}}
									>
										{viewMode === "default" ? (
											<>
												<ArrowUp size={18} /> Default
											</>
										) : viewMode === "current-only" ? (
											<>
												<ArrowDown size={18} /> Current Only
											</>
										) : (
											<>
												<Presentation size={18} /> Presentation
											</>
										)}
									</button>
									<button
										onClick={() => {
											setShowSettings(!showSettings);
											setShowSidebar(false);
										}}
										className="btn"
										style={{
											display: "flex",
											alignItems: "center",
											gap: "0.5rem",
											justifyContent: "center",
											fontSize: "0.9rem",
										}}
									>
										<Settings size={18} /> Settings
									</button>
								</div>
							</div>
							<h2
								style={{
									color: "var(--primary)",
									marginBottom: "1.5rem",
									textTransform: "uppercase",
									letterSpacing: "2px",
									fontSize: "1rem",
									borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
									paddingBottom: "0.75rem",
								}}
							>
								Upcoming Items
							</h2>
							<div
								style={{
									flex: 1,
									overflowY: "auto",
									display: "flex",
									flexDirection: "column",
									gap: "0.75rem",
								}}
							>
								{(() => {
									// Calculate upcoming items with their start times
									const upcomingItems: Array<Item & { calculatedStartTime: Date }> = [];
									let accumulatedTime = service?.started_at
										? new Date(service.started_at)
										: new Date(service.start_time);

									// Find the index of the current item
									const currentIndex = service?.active_item_id
										? items.findIndex((i) => i.id === service.active_item_id)
										: -1;

									// Start from the item after current (or from the beginning if no current item)
									const startIndex = currentIndex >= 0 ? currentIndex + 1 : 0;

									// If there's a current item, start time calculation from its end
									if (currentIndex >= 0 && service?.started_at) {
										const current = items[currentIndex];
										accumulatedTime = new Date(
											new Date(service.started_at).getTime() + current.duration * 1000
										);
									}

									for (let i = startIndex; i < items.length; i++) {
										const item = items[i];
										upcomingItems.push({
											...item,
											calculatedStartTime: new Date(accumulatedTime),
										});
										accumulatedTime = new Date(accumulatedTime.getTime() + item.duration * 1000);
									}

									if (upcomingItems.length === 0) {
										return (
											<div
												style={{
													opacity: 0.5,
													textAlign: "center",
													padding: "2rem 0",
													fontSize: "0.9rem",
												}}
											>
												No upcoming items
											</div>
										);
									}

									return upcomingItems.map((item) => (
										<div
											key={item.id}
											style={{
												padding: "1rem",
												backgroundColor: "rgba(255, 255, 255, 0.05)",
												borderRadius: "8px",
												borderLeft: "4px solid transparent",
											}}
										>
											<div
												style={{
													display: "flex",
													justifyContent: "space-between",
													fontSize: "0.8rem",
													opacity: 0.7,
													marginBottom: "0.25rem",
												}}
											>
												<span>
													{item.calculatedStartTime.toLocaleTimeString([], {
														hour: "2-digit",
														minute: "2-digit",
													})}
												</span>
												<span>
													{Math.floor(item.duration / 60)}:
													{(item.duration % 60).toString().padStart(2, "0")}
												</span>
											</div>
											<div style={{ fontWeight: "bold" }}>{item.title}</div>
										</div>
									));
								})()}
							</div>
						</aside>
						</div>

						<style jsx>{`
							@media (max-width: 768px) {
								.live-dashboard-main {
									flex-direction: column;
									padding: 0 !important;
									gap: 0 !important;
									overflow: hidden !important;
									flex: 1 1 0% !important;
									min-height: 0 !important;
									height: auto !important;
								}
								.live-content-area {
									overflow: hidden !important;
									height: 100% !important;
									flex: 1 !important;
									display: flex !important;
									flex-direction: column !important;
								}
								.upcoming-sidebar {
									position: fixed !important;
									top: 0;
									left: 0;
									right: 0;
									bottom: 0;
									width: 100% !important;
									height: 100% !important;
									z-index: 2000;
									background-color: #1a1a1a !important;
									padding-top: 4rem !important; /* Space for close button */
								}
								.upcoming-sidebar.visible {
									display: flex !important;
								}
							}
						`}</style>
					</main>
				</>
			)}

			{/* Settings Panel */}
			{showSettings && (
				<div
					style={{
						position: "fixed",
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						backgroundColor: "rgba(0, 0, 0, 0.8)",
						backdropFilter: "blur(10px)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						zIndex: 2100,
					}}
					onClick={() => setShowSettings(false)}
				>
					<div
						style={{
							backgroundColor: "#1e1e1e",
							borderRadius: "16px",
							padding: "2rem",
							border: "2px solid var(--primary)",
							width: "500px",
							maxWidth: "90vw",
							maxHeight: "90vh",
							display: "flex",
							flexDirection: "column",
						}}
						onClick={(e) => e.stopPropagation()}
					>
						<h2 style={{ marginBottom: "1.5rem", color: "var(--primary)" }}>Display Settings</h2>

						{/* Tabs */}
						<div
							style={{
								display: "flex",
								gap: "1rem",
								marginBottom: "1.5rem",
								borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
							}}
						>
							<button
								onClick={() => setActiveTab("visibility")}
								style={{
									padding: "0.5rem 1rem",
									background: "transparent",
									border: "none",
									borderBottom:
										activeTab === "visibility"
											? "2px solid var(--primary)"
											: "2px solid transparent",
									color: activeTab === "visibility" ? "var(--primary)" : "white",
									cursor: "pointer",
									fontSize: "1rem",
									opacity: activeTab === "visibility" ? 1 : 0.7,
								}}
							>
								Visibility
							</button>
							<button
								onClick={() => setActiveTab("fonts")}
								style={{
									padding: "0.5rem 1rem",
									background: "transparent",
									border: "none",
									borderBottom:
										activeTab === "fonts" ? "2px solid var(--primary)" : "2px solid transparent",
									color: activeTab === "fonts" ? "var(--primary)" : "white",
									cursor: "pointer",
									fontSize: "1rem",
									opacity: activeTab === "fonts" ? 1 : 0.7,
								}}
							>
								Font Sizes
							</button>
							<button
								onClick={() => setActiveTab("share")}
								style={{
									padding: "0.5rem 1rem",
									background: "transparent",
									border: "none",
									borderBottom:
										activeTab === "share" ? "2px solid var(--primary)" : "2px solid transparent",
									color: activeTab === "share" ? "var(--primary)" : "white",
									cursor: "pointer",
									fontSize: "1rem",
									opacity: activeTab === "share" ? 1 : 0.7,
								}}
							>
								Share
							</button>
						</div>

						<div style={{ overflowY: "auto", flex: 1, paddingRight: "0.5rem" }}>
							{activeTab === "visibility" && (
								<>
									<div style={{ marginBottom: "1.5rem" }}>
										<p style={{ opacity: 0.7, marginBottom: "1rem" }}>
											Select which technical columns to display:
										</p>
										{[
											{ key: "audio" as const, label: "Audio" },
											{ key: "video" as const, label: "Video" },
											{ key: "presenting" as const, label: "Presenting" },
											{ key: "lighting" as const, label: "Lighting" },
										].map(({ key, label }) => (
											<label
												key={key}
												style={{
													display: "flex",
													alignItems: "center",
													gap: "0.75rem",
													padding: "0.75rem",
													cursor: "pointer",
													borderRadius: "8px",
													marginBottom: "0.5rem",
													backgroundColor: visibleColumns[key]
														? "rgba(255, 255, 255, 0.05)"
														: "transparent",
												}}
											>
												<input
													type="checkbox"
													checked={visibleColumns[key]}
													onChange={(e) =>
														setVisibleColumns((prev) => ({
															...prev,
															[key]: e.target.checked,
														}))
													}
													style={{ width: "20px", height: "20px", cursor: "pointer" }}
												/>
												<span style={{ fontSize: "1.1rem" }}>{label}</span>
											</label>
										))}
									</div>
									<div
										style={{
											marginBottom: "1.5rem",
											paddingTop: "1rem",
											borderTop: "1px solid rgba(255, 255, 255, 0.1)",
										}}
									>
										<p style={{ opacity: 0.7, marginBottom: "1rem" }}>
											Current item display options:
										</p>
										<label
											style={{
												display: "flex",
												alignItems: "center",
												gap: "0.75rem",
												padding: "0.75rem",
												cursor: "pointer",
												borderRadius: "8px",
												marginBottom: "0.5rem",
												backgroundColor: showCurrentItemDescription
													? "rgba(255, 255, 255, 0.05)"
													: "transparent",
											}}
										>
											<input
												type="checkbox"
												checked={showCurrentItemDescription}
												onChange={(e) => setShowCurrentItemDescription(e.target.checked)}
												style={{ width: "20px", height: "20px", cursor: "pointer" }}
											/>
											<span style={{ fontSize: "1.1rem" }}>Show current item description</span>
										</label>
										<label
											style={{
												display: "flex",
												alignItems: "center",
												gap: "0.75rem",
												padding: "0.75rem",
												cursor: "pointer",
												borderRadius: "8px",
												backgroundColor: showCountdown
													? "rgba(255, 255, 255, 0.05)"
													: "transparent",
											}}
										>
											<input
												type="checkbox"
												checked={showCountdown}
												onChange={(e) => setShowCountdown(e.target.checked)}
												style={{ width: "20px", height: "20px", cursor: "pointer" }}
											/>
											<span style={{ fontSize: "1.1rem" }}>Show countdown timer</span>
										</label>
									</div>
									<div
										style={{
											marginBottom: "1.5rem",
											paddingTop: "1rem",
											borderTop: "1px solid rgba(255, 255, 255, 0.1)",
										}}
									>
										<p style={{ opacity: 0.7, marginBottom: "1rem" }}>Next item display options:</p>
										<label
											style={{
												display: "flex",
												alignItems: "center",
												gap: "0.75rem",
												padding: "0.75rem",
												cursor: "pointer",
												borderRadius: "8px",
												marginBottom: "0.5rem",
												backgroundColor: showNextItemDescription
													? "rgba(255, 255, 255, 0.05)"
													: "transparent",
											}}
										>
											<input
												type="checkbox"
												checked={showNextItemDescription}
												onChange={(e) => setShowNextItemDescription(e.target.checked)}
												style={{ width: "20px", height: "20px", cursor: "pointer" }}
											/>
											<span style={{ fontSize: "1.1rem" }}>Show next item description</span>
										</label>
										<label
											style={{
												display: "flex",
												alignItems: "center",
												gap: "0.75rem",
												padding: "0.75rem",
												cursor: "pointer",
												borderRadius: "8px",
												backgroundColor: showNextItemDuration
													? "rgba(255, 255, 255, 0.05)"
													: "transparent",
											}}
										>
											<input
												type="checkbox"
												checked={showNextItemDuration}
												onChange={(e) => setShowNextItemDuration(e.target.checked)}
												style={{ width: "20px", height: "20px", cursor: "pointer" }}
											/>
											<span style={{ fontSize: "1.1rem" }}>Show next item duration</span>
										</label>
									</div>
									<div
										style={{
											marginBottom: "1.5rem",
											paddingTop: "1rem",
											borderTop: "1px solid rgba(255, 255, 255, 0.1)",
										}}
									>
										<p style={{ opacity: 0.7, marginBottom: "1rem" }}>Top bar & controls:</p>
										{[
											{
												label: "Show global timer in top bar",
												checked: showGlobalTimer,
												onChange: setShowGlobalTimer,
											},
											{
												label: "Show segment timer in top bar",
												checked: showTopBarSegmentTimer,
												onChange: setShowTopBarSegmentTimer,
											},
											{
												label: "Show next item in top bar",
												checked: showTopBarNextItem,
												onChange: setShowTopBarNextItem,
											},
											{
												label: "Show clock",
												checked: showClock,
												onChange: setShowClock,
											},
											{
												label: "Show next item button",
												checked: showNextItemButton,
												onChange: setShowNextItemButton,
											},
										].map(({ label, checked, onChange }) => (
											<label
												key={label}
												style={{
													display: "flex",
													alignItems: "center",
													gap: "0.75rem",
													padding: "0.75rem",
													cursor: "pointer",
													borderRadius: "8px",
													marginBottom: "0.5rem",
													backgroundColor: checked
														? "rgba(255, 255, 255, 0.05)"
														: "transparent",
												}}
											>
												<input
													type="checkbox"
													checked={checked}
													onChange={(e) => onChange(e.target.checked)}
													style={{ width: "20px", height: "20px", cursor: "pointer" }}
												/>
												<span style={{ fontSize: "1.1rem" }}>{label}</span>
											</label>
										))}
									</div>
								</>
							)}

							{activeTab === "fonts" && (
								<div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
									<div>
										<p
											style={{
												opacity: 0.7,
												marginBottom: "1rem",
												borderBottom: "1px solid rgba(255,255,255,0.1)",
												paddingBottom: "0.5rem",
											}}
										>
											Current Item
										</p>
										<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Title Size ({fontSizeCurrentTitle}rem)
												</label>
												<input
													type="range"
													min="1"
													max="8"
													step="0.1"
													value={fontSizeCurrentTitle}
													onChange={(e) =>
														setFontSizeCurrentTitle(parseFloat(e.target.value))
													}
													style={{ width: "100%" }}
												/>
											</div>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Description Size ({fontSizeCurrentDesc}rem)
												</label>
												<input
													type="range"
													min="0.5"
													max="5"
													step="0.1"
													value={fontSizeCurrentDesc}
													onChange={(e) => setFontSizeCurrentDesc(parseFloat(e.target.value))}
													style={{ width: "100%" }}
												/>
											</div>
											<div style={{ gridColumn: "span 2" }}>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Timer Size ({fontSizeTimer}rem)
												</label>
												<input
													type="range"
													min="2"
													max="12"
													step="0.1"
													value={fontSizeTimer}
													onChange={(e) => setFontSizeTimer(parseFloat(e.target.value))}
													style={{ width: "100%" }}
												/>
											</div>
										</div>
									</div>

									<div>
										<p
											style={{
												opacity: 0.7,
												marginBottom: "1rem",
												borderBottom: "1px solid rgba(255,255,255,0.1)",
												paddingBottom: "0.5rem",
											}}
										>
											Next Item
										</p>
										<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Title Size ({fontSizeNextTitle}rem)
												</label>
												<input
													type="range"
													min="1"
													max="6"
													step="0.1"
													value={fontSizeNextTitle}
													onChange={(e) => setFontSizeNextTitle(parseFloat(e.target.value))}
													style={{ width: "100%" }}
												/>
											</div>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Description Size ({fontSizeNextDesc}rem)
												</label>
												<input
													type="range"
													min="0.5"
													max="4"
													step="0.1"
													value={fontSizeNextDesc}
													onChange={(e) => setFontSizeNextDesc(parseFloat(e.target.value))}
													style={{ width: "100%" }}
												/>
											</div>
											<div style={{ gridColumn: "span 2" }}>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Duration Size ({fontSizeNextDuration}rem)
												</label>
												<input
													type="range"
													min="0.5"
													max="4"
													step="0.1"
													value={fontSizeNextDuration}
													onChange={(e) =>
														setFontSizeNextDuration(parseFloat(e.target.value))
													}
													style={{ width: "100%" }}
												/>
											</div>
										</div>
									</div>

									<div>
										<p
											style={{
												opacity: 0.7,
												marginBottom: "1rem",
												borderBottom: "1px solid rgba(255,255,255,0.1)",
												paddingBottom: "0.5rem",
											}}
										>
											Top Bar & Controls
										</p>
										<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Global Timer Size ({fontSizeGlobalTimer}rem)
												</label>
												<input
													type="range"
													min="0.75"
													max="5"
													step="0.1"
													value={fontSizeGlobalTimer}
													onChange={(e) =>
														setFontSizeGlobalTimer(parseFloat(e.target.value))
													}
													style={{ width: "100%" }}
												/>
											</div>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Segment Timer Size ({fontSizeTopBarSegmentTimer}rem)
												</label>
												<input
													type="range"
													min="0.75"
													max="5"
													step="0.1"
													value={fontSizeTopBarSegmentTimer}
													onChange={(e) =>
														setFontSizeTopBarSegmentTimer(parseFloat(e.target.value))
													}
													style={{ width: "100%" }}
												/>
											</div>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Next Item Size ({fontSizeTopBarNextItem}rem)
												</label>
												<input
													type="range"
													min="0.75"
													max="3"
													step="0.05"
													value={fontSizeTopBarNextItem}
													onChange={(e) =>
														setFontSizeTopBarNextItem(parseFloat(e.target.value))
													}
													style={{ width: "100%" }}
												/>
											</div>
											<div>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Clock Size ({fontSizeClock}rem)
												</label>
												<input
													type="range"
													min="0.75"
													max="5"
													step="0.1"
													value={fontSizeClock}
													onChange={(e) => setFontSizeClock(parseFloat(e.target.value))}
													style={{ width: "100%" }}
												/>
											</div>
											<div style={{ gridColumn: "span 2" }}>
												<label
													style={{
														display: "block",
														marginBottom: "0.5rem",
														fontSize: "0.9rem",
													}}
												>
													Next Item Button Size ({fontSizeNextButton}rem)
												</label>
												<input
													type="range"
													min="0.75"
													max="2.5"
													step="0.05"
													value={fontSizeNextButton}
													onChange={(e) =>
														setFontSizeNextButton(parseFloat(e.target.value))
													}
													style={{ width: "100%" }}
												/>
											</div>
										</div>
									</div>
								</div>
							)}

							{activeTab === "share" && (
								<div>
									<p style={{ opacity: 0.7, marginBottom: "1rem" }}>Share your layout:</p>
									<button
										onClick={copyLayoutUrl}
										style={{
											width: "100%",
											padding: "0.75rem 1.5rem",
											borderRadius: "8px",
											border: "1px solid rgba(255, 255, 255, 0.2)",
											backgroundColor: "rgba(255, 255, 255, 0.05)",
											color: "white",
											cursor: "pointer",
											fontSize: "1rem",
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											gap: "0.5rem",
											transition: "all 0.2s",
										}}
										onMouseEnter={(e) => {
											e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.1)";
										}}
										onMouseLeave={(e) => {
											e.currentTarget.style.backgroundColor = "rgba(255, 255, 255, 0.05)";
										}}
									>
										{showCopyNotification ? (
											<>
												<Check size={16} /> Copied to clipboard!
											</>
										) : (
											<>
												<LinkIcon size={16} /> Copy shareable link
											</>
										)}
									</button>
								</div>
							)}
						</div>

						<div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
							<button
								onClick={resetSettings}
								style={{
									padding: "0.75rem 1.5rem",
									borderRadius: "8px",
									border: "1px solid rgba(255, 255, 255, 0.2)",
									backgroundColor: "transparent",
									color: "white",
									cursor: "pointer",
									fontSize: "1rem",
								}}
							>
								Reset to Defaults
							</button>
							<button
								onClick={() => setShowSettings(false)}
								style={{
									padding: "0.75rem 1.5rem",
									borderRadius: "8px",
									border: "none",
									backgroundColor: "var(--primary)",
									color: "black",
									cursor: "pointer",
									fontSize: "1rem",
									fontWeight: "bold",
								}}
							>
								Close
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
