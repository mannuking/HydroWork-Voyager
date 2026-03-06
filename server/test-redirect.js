import axios from 'axios';

async function testRedirect() {
  const url = 'https://news.google.com/rss/articles/CBMiWkFVX3lxTE1IVEZJZXNoQ29JYm9LZkdfUnc2UzdRc1JTZHEwZXJFM1ZuWmd6Y3k0Ml9VT0hMSm1ra1FlQmtWU2RQX2tjVjJrVThoN0lGeDM5Wmd6YzdkTGRGdw?oc=5';
  
  try {
    const res = await axios.get(url, {
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 400
    });
    console.log("Status:", res.status);
    console.log("Headers:", res.headers);
    if (res.headers.location) {
      console.log("Redirect Location:", res.headers.location);
    }
    
    // Sometimes Google doesn't return 302, but 200 with meta refresh
    console.log("Data:", res.data.substring(0, 500));
  } catch (e) {
    console.log("Error:", e.message);
  }
}
testRedirect();