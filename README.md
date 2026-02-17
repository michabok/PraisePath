# PraisePath

> [!WARNING]
> **VIBE-CODE PROJECT** </br>
> This project completely written by AI. There is no guarantee that the code is optimized or follows best practices. It just works.

PraisePath is a real-time service management tool designed to help churches and event organizers coordinate their run-of-show with precision. It provides synchronized timers, technical cues, and a flexible display system for different roles (stage, tech, production).

## Features

### 📅 Service Management (Dashboard)
- Create and schedule new services with dates and times.
- Manage the list of upcoming services.
- Quick access to View, Edit, Live, and Controller interfaces for each service.

### 👁️ Service View
- A comprehensive, read-only table of the entire service order.
- Calculates exact start times for each item based on duration.
- Displays technical notes for Audio, Video, Presenting, and Lighting.
- Mobile-friendly card layout for smaller screens.

### 🎮 Controller (Admin)
- **Total Service Timer:** powerful main timer supporting "Elapsed", "Countdown", and "Countdown to Time" modes.
- **Live Control:** Start and stop specific items to keep everyone safely synchronized.
- **Time Adjustment:** Add or subtract time on the fly to handle unexpected delays or saved time.
- **Real-time Status:** Monitoring of current active item and progression.

### 🔴 Live Dashboard
- **Real-time Display:** Shows the current item, countdown, and next item clear and large.
- **Customizable Interface:**
  - Toggle sidebar for upcoming items.
  - Adjust font sizes for different elements.
  - "Timer Only" mode for stage displays.
  - "Fullscreen" support.
- **Sync:** Automatically updates based on actions taken in the Controller.

## Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Run the Development Server**
   ```bash
   npm run dev
   ```

3. **Open the App**
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## Technology Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Database:** SQLite (better-sqlite3)
- **Styling:** CSS Modules & Inline Styles
- **Icons:** Lucide React
