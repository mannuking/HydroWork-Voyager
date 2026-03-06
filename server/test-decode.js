function extractGoogleNewsUrl(encodedUrl) {
    try {
        const match = encodedUrl.match(/articles\/([A-zA-Z0-9_-]+)/);
        if (!match) return encodedUrl;
        
        const b64 = match[1];
        const buffer = Buffer.from(b64, 'base64url');
        const decoded = buffer.toString('utf-8');
        
        // Extract a valid URL
        const urlMatch = decoded.match(/https?:\/\/[a-zA-Z0-9-._~:/?#[\]@!$&'()*+,;=%]+/);
        if (urlMatch) {
            return urlMatch[0];
        }
        return encodedUrl;
    } catch (e) {
        return encodedUrl;
    }
}

const urls = [
    "https://news.google.com/rss/articles/CBMiJWh0dHBzOi8vd3d3LmJiYy5jby51ay9uZXdzL3dvcmxkLXVzLWNhbmFkYS02NzMyNjg1MtIBAA?oc=5",
    "https://news.google.com/rss/articles/CBMibmh0dHBzOi8vd3d3LnJldXRlcnMuY29tL3dvcmxkL2V1cm9wZS9ydXNzaWEtbGF1bmNoZXMtc3dhcm0tZHJvbmVzLWF0dGFjay1reWl2LW9mZmljaWFscy1zYXktMjAyMy0wNS0yOC_SAQA?oc=5"
];

urls.forEach(u => console.log(extractGoogleNewsUrl(u)));
