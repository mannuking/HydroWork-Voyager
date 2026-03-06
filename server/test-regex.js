const fs = require('fs');

const html = fs.readFileSync('out.html', 'utf8');

const regex = /<a[^>]*href=["'](http[^"']+)["'][^>]*>/g;
let m;
while ((m = regex.exec(html)) !== null) {
    if (m[1].includes('google.com')) continue;
    console.log("Found URL:", m[1]);
}
