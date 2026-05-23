const express = require('express');
const cors = require('cors');
const Parser = require('rss-parser');
const path = require('path');

const app = express();
const parser = new Parser();

app.use(cors());
app.use(express.static('public')); // Serve the vanilla frontend

// Define our news sources
const sources = {
    hindu_national: 'https://www.thehindu.com/news/national/feeder/default.rss',
    hindu_international: 'https://www.thehindu.com/news/international/feeder/default.rss',
    bbc_world: 'http://feeds.bbci.co.uk/news/world/rss.xml',
    nyt_world: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    toi_top: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
    ndtv_top: 'https://feeds.feedburner.com/ndtvnews-top-stories',
    cnn_world: 'http://rss.cnn.com/rss/edition.rss',
    aljazeera: 'https://www.aljazeera.com/xml/rss/all.xml',
    techcrunch: 'https://techcrunch.com/feed/',
    bbc_business: 'http://feeds.bbci.co.uk/news/business/rss.xml'
};

// Simple In-Memory Cache
const cache = {};
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// API Endpoint to fetch news
app.get('/api/news', async (req, res) => {
    const category = req.query.category || 'all';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    
    try {
        // Check Cache First
        if (cache[category] && (Date.now() - cache[category].timestamp < CACHE_TTL)) {
            const cachedArticles = cache[category].articles;
            const startIndex = (page - 1) * limit;
            const paginatedArticles = cachedArticles.slice(startIndex, startIndex + limit);
            return res.json({ 
                articles: paginatedArticles, 
                hasMore: startIndex + limit < cachedArticles.length 
            });
        }

        let feedsToFetch = [];
        
        if (category === 'india') {
            feedsToFetch = [sources.hindu_national, sources.toi_top, sources.ndtv_top];
        } else if (category === 'global') {
            feedsToFetch = [sources.hindu_international, sources.bbc_world, sources.nyt_world, sources.cnn_world, sources.aljazeera];
        } else if (category === 'tech') {
            feedsToFetch = [sources.techcrunch];
        } else if (category === 'business') {
            feedsToFetch = [sources.bbc_business];
        } else {
            feedsToFetch = Object.values(sources);
        }

        const feedPromises = feedsToFetch.map(async (url) => {
            try {
                const feed = await parser.parseURL(url);
                
                let cleanSource = feed.title || 'Unknown Source';
                if (url.includes('thehindu.com')) cleanSource = 'The Hindu';
                else if (url.includes('bbci.co.uk') && url.includes('business')) cleanSource = 'BBC Business';
                else if (url.includes('bbci.co.uk')) cleanSource = 'BBC News';
                else if (url.includes('nytimes.com')) cleanSource = 'New York Times';
                else if (url.includes('timesofindia')) cleanSource = 'Times of India';
                else if (url.includes('ndtvnews')) cleanSource = 'NDTV';
                else if (url.includes('cnn.com')) cleanSource = 'CNN';
                else if (url.includes('aljazeera.com')) cleanSource = 'Al Jazeera';
                else if (url.includes('techcrunch.com')) cleanSource = 'TechCrunch';

                return feed.items.map(item => ({
                    title: item.title,
                    link: item.link,
                    pubDate: item.pubDate,
                    contentSnippet: item.contentSnippet,
                    fullContent: item['content:encoded'] || item.content || item.contentSnippet,
                    source: cleanSource
                }));
            } catch (err) {
                console.error(`Error parsing feed ${url}:`, err);
                return [];
            }
        });

        const results = await Promise.all(feedPromises);
        let allArticles = results.flat();
        
        // Sort by date descending
        allArticles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
        
        // Save to cache
        cache[category] = {
            articles: allArticles,
            timestamp: Date.now()
        };

        const startIndex = (page - 1) * limit;
        const paginatedArticles = allArticles.slice(startIndex, startIndex + limit);
        
        res.json({ 
            articles: paginatedArticles, 
            hasMore: startIndex + limit < allArticles.length 
        });
    } catch (error) {
        console.error('Error fetching news:', error);
        res.status(500).json({ error: 'Failed to fetch news' });
    }
});

const PORT = process.env.PORT || 3000;

// Start Server locally, but export for Vercel Serverless
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = app;
