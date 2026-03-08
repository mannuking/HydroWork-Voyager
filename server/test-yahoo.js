import Parser from 'rss-parser';
const parser = new Parser({
  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
});
parser.parseURL('https://news.search.yahoo.com/search?p=India+conflict&ei=UTF-8&flt=typ:news&output=rss')
  .then(f => console.log("YAHOO SUCCESS:", f.items.slice(0, 2).map(i => i.title)))
  .catch(e => console.error("YAHOO ERROR:", e));
