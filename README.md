# TripCraft Pro (Web Edition — GitHub Pages Ready)

Premium **Glassmorphism** animated group trip planner built with React 18, Vite, Tailwind CSS, PWA Service Worker (`sw.js`), and GitHub Actions auto-deploy.

## Features Included
- **Glassmorphism UI + Theme Switcher:** Toggle between Dark Aurora Glass and Warm Sunset Glass.
- **Interactive "Take a Tour":** Built-in 7-step spotlight walkthrough for new users.
- **Gemini AI & PDF-to-Animated:** Enter your Gemini API key in the UI to auto-generate itineraries, timings, cover artwork, and AI weather/packing lists—or upload any trip PDF to convert it into an animated plan.
- **Passcode Lock & Roles:** Shared `#trip=...` links require your Trip Passcode (`ORCHHA27` by default), prompt friends to RSVP (`Confirmed` / `Maybe` / `Pending`), and restrict core edits to **Group Admin** (`Admin PIN: 9999`).
- **Expense Splitter + Direct UPI Pay:** Auto-calculates minimal settlements with `upi://pay` links, Settled toggle, and WhatsApp dues share.
- **Group Polls, Live Chat & Photo Memory Slideshow:** Vote on trip choices, chat (with optional free Firebase Realtime Database URL for live multi-device sync), and play an animated Photo & Reel Slideshow.
- **PIN-Protected Ticket & ID Vault + Smart Packing + SOS Quick Dial:** Offline-ready ticket storage, weather-aware packing list, and 1-tap `112` / `139` / Hotel emergency calls.
- **Live "Now / Next Up" Mode + Printable Settlement Report:** Highlights current/next activity and exports a standalone printable HTML report.

## Deploy Live on GitHub Pages (2 Minutes)
1. Push the project to the repository's `main` branch.
2. In the repository, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Open the **Actions** tab and wait for **Deploy TripCraft Pro to GitHub Pages** to finish successfully.
4. The live app URL is `https://vishalrajbhardwaj.github.io/tripcraft-pro/`.

## Local Development
```bash
npm install
npm run dev
```
