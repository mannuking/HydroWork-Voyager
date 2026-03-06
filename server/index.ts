import express from 'express';
import cors from 'cors';
import Parser from 'rss-parser';
import axios from 'axios';
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';

const app = express();
const port = 3001;

app.use(cors());

const parser = new Parser();

app.get('/api/news/:country', async (req, res) => {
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
  const { url } = req.query;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid URL' });
  }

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
    });

    const dom = new JSDOM(response.data, { url: targetUrl });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article) {
      return res.json({ targetUrl, error: 'Failed to parse article content.' });
    }

    res.json({
      targetUrl,
      title: article.title,
      content: article.content,
      textContent: article.textContent,
      excerpt: article.excerpt,
      byline: article.byline,
      siteName: article.siteName,
      image: dom.window.document.querySelector('meta[property="og:image"]')?.getAttribute('content') || null,
      length: article.length
    });
  } catch (error) {
    console.error('Error fetching/parsing article:', error);
    // If we fail, we still want to return the targetUrl so the frontend can fallback to iframe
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
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000,
    });

    const finalUrl = response.request.res.responseUrl || url;
    let html = response.data.toString('utf-8');

    // Inject base URL so relative paths in iframe still work
    const origin = new URL(finalUrl).origin;
    html = html.replace('<head>', `<head><base href="${origin}/">`);

    // We strip CSP and X-Frame-Options to allow framing
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(html);
  } catch (err) {
    res.status(500).send('Proxy Failed');
  }
});

app.listen(port, () => {
  console.log(`Global News Server running on http://localhost:${port}`);
});
