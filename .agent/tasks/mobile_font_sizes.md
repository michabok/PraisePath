# Mobile Font Size Adjustment for Live Dashboard

## Objective
Make font sizes (Titles, Descriptions, Timer, etc.) smaller by default on mobile devices in the Live Dashboard view.

## Changes Implemented
- Modified `components/LiveDashboard.tsx`:
    - Updated the `useEffect` hook that runs on mount/searchParams change to check for mobile width (`window.innerWidth <= 768`).
    - If mobile and no URL layout params are present, set smaller default font sizes for:
        - Current Item Title: 2.5rem (was 4rem)
        - Current Item Description: 1.25rem (was 2rem)
        - Timer: 4rem (was 6rem)
        - Next Item Title: 1.5rem (was 2.5rem)
        - Next Item Description: 1rem (was 1.25rem)
        - Next Item Duration: 1rem (was 1.25rem)
    - Updated `resetSettings` function to also respect these mobile defaults when resetting.

## Verification
- On mobile devices (width <= 768px), the font sizes should automatically initialize to the smaller values.
- Clicking "Reset to Defaults" on mobile should restore these smaller values instead of the desktop defaults.
- Desktop behavior remains unchanged (larger defaults).
