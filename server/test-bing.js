import Parser from 'rss-parser';
const parser = new Parser({
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
});
parser.parseURL('https://www.bing.com/news/search?q=India+conflict&format=rss')
  .then(f => console.log("BING SUCCESS:", f.items.slice(0, 2).map(i => i.title)))
  .catch(e => console.error("BING ERROR:", e));
