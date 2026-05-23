# 📰 News Fetcher Pro

A premium, Apple-inspired Single Page Application (SPA) that aggregates live news from top National and Global sources. It features an advanced caching system, infinite scrolling, dark/light modes, and a custom PDF generator to build personalized news briefings.

## ✨ Features
- **Live RSS Aggregation:** Real-time news fetched across National, Global, Technology, and Business categories.
- **Advanced Caching:** 5-minute server-side in-memory cache for lightning-fast responses.
- **Smart PDF Generator:** Select articles using custom checkboxes and instantly generate a formatted PDF briefing (Point-wise or Paragraphs).
- **Apple-Inspired UI:** Premium Minimalist design with a CSS Masonry Grid, horizontal scrolling carousels, and native Dark/Light/System theme toggles.
- **Infinite Scrolling:** Vertical lazy loading via `IntersectionObserver` and shimmering skeleton loaders.

## 🛠️ Tech Stack
- **Frontend:** Vanilla JavaScript (SPA Router), HTML5, Vanilla CSS (CSS Variables, Grid, Flexbox)
- **Backend:** Node.js, Express.js
- **Libraries:** `rss-parser` (for XML parsing), `html2pdf.js` (for client-side PDF generation)
- **Deployment:** Configured for Vercel Serverless Functions

## 🌐 Supported News Sources
The application currently aggregates feeds from the following premium outlets:
- **National (India):** The Hindu, Times of India (TOI), NDTV
- **Global:** BBC World, New York Times, CNN, Al Jazeera
- **Technology:** TechCrunch
- **Business:** BBC Business

## 🚀 Running Locally
1. Clone the repository
2. Run `npm install` to install dependencies
3. Run `npm start` or `node server.js`
4. Open `http://localhost:3000` in your browser.
