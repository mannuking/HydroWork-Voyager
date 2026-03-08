
### Lesson (2026-03-09 00:22)
**Task:** Hey, I don't like the changes! Nothing is happening. It is still keeping loading on the new section. It is not giving me any, not even the news which 
**Issue:** The assistant introduced a regular expression for stripping CSS/scripts that caused catastrophic backtracking, freezing the Node.js server and resulting in an infinite loading loop on the frontend.
- DO NOT use complex or greedy regular expressions for parsing or stripping HTML/CSS, as they can cause catastrophic backtracking in Node.js.
- DO wrap critical data processing and AI/NLP sentiment engines in strict try-catch blocks to ensure graceful degradation.
- DO ensure endpoints always return a response or timeout gracefully so the frontend does not get stuck in infinite loading states.
- DO use safe HTML parsing libraries (like Cheerio) instead of raw regex when processing scraped web content.
