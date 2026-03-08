import express from 'express';
import cors from 'cors';
import Parser from 'rss-parser';
import axios from 'axios';
import { JSDOM, VirtualConsole } from 'jsdom';
import { Readability } from '@mozilla/readability';
import * as cheerio from 'cheerio';
import { generateImpactMatrix } from './impact-matrix.js';
import Sentiment from 'sentiment';
import nlp from 'compromise';

const app = express();
const port = 3001;

app.use(cors());

const parser = new Parser({ 
  timeout: 8000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
  }
});
const sentimentAnalyzer = new Sentiment();

app.get('/api/global-tension', async (req, res) => {
  // Set timeout to prevent holding connection
  req.setTimeout(15000, () => {
    if (!res.headersSent) res.status(504).json({ error: 'Global tension scan timed out' });
  });

  try {
    // Fetch top world news to gauge current global sentiment
    const feed = await parser.parseURL(`https://www.bing.com/news/search?q=world+geopolitics+international+relations&format=rss`);
    const tensionMap: Record<string, number> = {};
    
    // Only process up to 20 items to avoid CPU overload
    const itemsToProcess = feed.items.slice(0, 20);

    itemsToProcess.forEach(item => {
      const text = (item.title || '') + ' ' + (item.contentSnippet || '');
      // Truncate text for nlp processing to avoid any possible lockup
      const safeText = text.substring(0, 1000); 
      
      try {
        const doc = nlp(safeText);
        const places = doc.places().out('array');
        const result = sentimentAnalyzer.analyze(safeText);
        const score = result.comparative; // Negative means tension/conflict, positive means peace/agreements
        
        places.forEach((place: string) => {
          const name = place.replace(/[^\w\s]/gi, '').trim();
          if (name.length > 2) {
             // Aggregate sentiment scores for mentioned locations
             if (!tensionMap[name]) tensionMap[name] = 0;
             tensionMap[name] += score;
          }
        });
      } catch (e) {
        // Skip this item if NLP fails
        console.error("NLP error on tension map:", e);
      }
    });

    res.json(tensionMap);
  } catch (error) {
    console.error('Error calculating global tension:', error);
    res.status(500).json({ error: 'Failed to calculate tension heatmap' });
  }
});

app.get('/api/news/:country', async (req, res) => {
  req.setTimeout(15000, () => {
    if (!res.headersSent) res.status(504).json({ error: 'Regional news scan timed out' });
  });

  try {
    const { country } = req.params;
    const query = encodeURIComponent(`${country} (conflict OR war OR news)`);
    const feed = await parser.parseURL(`https://www.bing.com/news/search?q=${query}&format=rss`);
    
    const news = feed.items.slice(0, 15).map((item) => {
      let finalLink = item.link;
      if (item.link) {
        try {
          const urlObj = new URL(item.link);
          const encodedUrl = urlObj.searchParams.get('url');
          if (encodedUrl) {
            finalLink = encodedUrl;
          }
        } catch(e) {}
      }

      return {
        title: item.title,
        link: finalLink,
        pubDate: item.pubDate,
        source: item.source || 'News Source',
      };
    });

    res.json({ country, news });
  } catch (error) {
    console.error('Error fetching news:', error);
    res.status(500).json({ error: 'Failed to fetch news' });
  }
});

function resolveNewsUrl(sourceUrl: string): string {
  try {
    const urlObj = new URL(sourceUrl);
    const encodedUrl = urlObj.searchParams.get('url');
    if (encodedUrl) {
      return encodedUrl;
    }
  } catch (e) {
    // Ignore error and fall back to original url
  }
  return sourceUrl;
}

app.get('/api/article', async (req, res) => {
  const { url, title } = req.query;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid URL' });
  }

  // Set timeout to prevent holding the connection
  req.setTimeout(15000, () => {
    if (!res.headersSent) res.status(504).json({ error: 'Source server connection timed out' });
  });

  const sourceCountry = typeof req.query.country === 'string' ? req.query.country : 'Unknown';
  const articleTitle = typeof title === 'string' ? title : 'Geopolitical Event';

  try {
    // 1. Resolve the URL if it's still wrapped
    let targetUrl = resolveNewsUrl(url);

    // 2. Try fetching the final article
    const response = await axios.get(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      timeout: 10000,
      validateStatus: () => true // Prevent axios from throwing on 403/500 so we can still attempt to parse or fallback gracefully
    });

    let html = typeof response.data === 'string' ? response.data : '';
    
    // Use Cheerio to safely parse and strip heavy non-content tags instead of regex
    const $ = cheerio.load(html);
    $('script, style, svg, noscript, iframe, link[rel="stylesheet"]').remove();
    html = $.html();

    const virtualConsole = new VirtualConsole();
    virtualConsole.on("error", () => {}); // Ignore all CSS parsing and subresource errors
    virtualConsole.on("warn", () => {});
    virtualConsole.on("info", () => {});
    virtualConsole.on("dir", () => {});

    const dom = new JSDOM(html, { url: targetUrl, virtualConsole });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    // Generate fallback matrix if parsing failed but we still want UI
    if (!article || response.status >= 400) {
      return res.json({ targetUrl, error: 'Failed to parse article content.' });
    }

    const impactMatrix = generateImpactMatrix(article.textContent || article.excerpt || articleTitle, article.title || articleTitle, sourceCountry);

    res.json({
      targetUrl,
      title: article.title,
      content: article.content,
      textContent: article.textContent,
      excerpt: article.excerpt,
      byline: article.byline,
      siteName: article.siteName,
      image: dom.window.document.querySelector('meta[property="og:image"]')?.getAttribute('content') || null,
      length: article.length,
      impactMatrix
    });
  } catch (error) {
    console.error('Error fetching/parsing article:', error);
    // If we fail completely (e.g. DNS error), we just fallback to iframe without the AI matrix
    res.json({ targetUrl: url, error: 'Failed to load article from source.' });
  }
});

app.get('/api/proxy', async (req, res) => {
  const { url } = req.query;
  if (!url || typeof url !== 'string') {
    return res.status(400).send('Missing URL');
  }

  try {
    const decodedUrl = resolveNewsUrl(url);
    const response = await axios.get(decodedUrl, {
      responseType: 'arraybuffer',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
        'Accept-Language': 'en-US,en;q=0.9',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 10000,
      validateStatus: () => true // Allow 403s and 500s to pass through gracefully to the iframe instead of crashing the proxy endpoint
    });

    const finalUrl = response.request?.res?.responseUrl || url;
    let html = response.data.toString('utf-8');

    // Inject base URL so relative paths in iframe still work
    try {
      const origin = new URL(finalUrl).origin;
      html = html.replace('<head>', `<head><base href="${origin}/">`);
    } catch(e) {}

    // We strip CSP and X-Frame-Options to allow framing
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(html);
  } catch (err) {
    console.error("Proxy Failed:", err);
    res.status(500).send('Proxy Failed');
  }
});

app.listen(port, () => {
  console.log(`Global News Server running on http://localhost:${port}`);
});
