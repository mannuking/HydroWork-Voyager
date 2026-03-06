import Parser from 'rss-parser';
const parser = new Parser();

async function test() {
  const feed = await parser.parseURL(`https://news.google.com/rss/search?q=India+conflict&hl=en-US&gl=US&ceid=US:en`);
  const link = feed.items[0].link;
  console.log("Original link:", link);
  
  try {
    const match = link.match(/articles\/([A-zA-Z0-9_-]+)/);
    if (!match) {
        console.log("No match");
        return;
    }
    
    const b64 = match[1];
    const buffer = Buffer.from(b64, 'base64url');
    const decoded = buffer.toString('utf-8');
    console.log("Decoded string:", decoded);
    
    const urlMatch = decoded.match(/https?:\/\/[a-zA-Z0-9-._~:/?#[\]@!$&'()*+,;=%]+/);
    if (urlMatch) {
      console.log("DECODED URL:", urlMatch[0]);
    } else {
      console.log("No URL match");
    }
  } catch (e) {
    console.log("Error:", e);
  }
}
test();