const axios = require('axios');

async function test() {
    const url = "http://localhost:3001/api/article?url=https://news.google.com/rss/articles/CBMiJWh0dHBzOi8vd3d3LmJiYy5jby51ay9uZXdzL3dvcmxkLXVzLWNhbmFkYS02NzMyNjg1MtIBAA?oc=5";
    try {
        const res = await axios.get(url);
        console.log("Success:", Object.keys(res.data));
        console.log("targetUrl:", res.data.targetUrl);
        console.log("Title:", res.data.title);
        console.log("Error:", res.data.error);
    } catch (e) {
        console.error("Failed:", e.message);
    }
}
test();
