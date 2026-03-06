import axios from 'axios';
import fs from 'fs';

async function testRedirect() {
  const url = 'https://news.google.com/rss/articles/CBMiWkFVX3lxTE1IVEZJZXNoQ29JYm9LZkdfUnc2UzdRc1JTZHEwZXJFM1ZuWmd6Y3k0Ml9VT0hMSm1ra1FlQmtWU2RQX2tjVjJrVThoN0lGeDM5Wmd6YzdkTGRGdw?oc=5';
  
  try {
    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      }
    });
    fs.writeFileSync('out.html', res.data);
    console.log("Wrote to out.html");
  } catch (e) {
    console.log("Error:", e.message);
  }
}
testRedirect();