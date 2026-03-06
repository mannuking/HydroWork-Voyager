import axios from 'axios';

async function testApi() {
  try {
    const res = await axios.get('http://localhost:3001/api/news/India');
    console.log(res.data.news[0]);
    
    if(res.data.news[0]) {
      const artRes = await axios.get(`http://localhost:3001/api/article?url=${encodeURIComponent(res.data.news[0].link)}`);
      console.log(artRes.data.title);
    }
  } catch (e) {
    console.log("Error:", e.message);
  }
}
testApi();