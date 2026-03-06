import Parser from 'rss-parser';

async function testBing() {
  const parser = new Parser();
  try {
    const feed = await parser.parseURL('https://www.bing.com/news/search?q=India+conflict&format=rss');
    console.log(feed.items.slice(0, 3).map(i => ({
      title: i.title,
      link: i.link
    })));
  } catch (e) {
    console.log("Error:", e.message);
  }
}
testBing();