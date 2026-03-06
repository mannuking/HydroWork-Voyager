import axios from 'axios';

async function test() {
  const url = 'https://news.google.com/rss/articles/CBMiWkFVX3lxTFBqM1EwYjI2OWVuUE40TUZyT1hSOWx4STFHMEVRN1dHQjQ3emV2LWpMOXA5M3FzYThnbGZRZUY5Wlg4YVB5X3ozZmJTeGJBc05rMkd1UDRWa1B3dw?oc=5';
  try {
    const res = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    console.log(res.data);
  } catch (e) {
    console.error(e.message);
  }
}
test();