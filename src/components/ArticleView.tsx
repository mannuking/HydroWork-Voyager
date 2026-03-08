import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, ExternalLink, ChevronLeft, ChevronRight, Orbit, ShieldAlert, Cpu } from 'lucide-react';
import axios from 'axios';
import DOMPurify from 'dompurify';

interface ArticleViewProps {
  newsItem: any;
  allNews: any[];
  onClose: () => void;
  onNavigate: (newsItem: any) => void;
  onArticleLoaded?: (articleData: any) => void;
}

export default function ArticleView({ newsItem, allNews, onClose, onNavigate, onArticleLoaded }: ArticleViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [articleData, setArticleData] = useState<any>(null);
  const [iframeMode, setIframeMode] = useState(false);

  const currentIndex = allNews.findIndex((item) => item.link === newsItem.link);
  const hasNext = currentIndex < allNews.length - 1;
  const hasPrev = currentIndex > 0;

  useEffect(() => {
    let isMounted = true;
    const fetchArticle = async () => {
      setLoading(true);
      setError(null);
      setArticleData(null);
      setIframeMode(false);
      
      try {
        const response = await axios.get(`http://localhost:3001/api/article?url=${encodeURIComponent(newsItem.link)}&country=${encodeURIComponent(newsItem.country || 'Unknown')}&title=${encodeURIComponent(newsItem.title || '')}`);
        if (isMounted) {
          // If the AI impact matrix is successfully generated (even via fallback), render it
          if (response.data.impactMatrix) {
            setArticleData(response.data);
            if (onArticleLoaded) onArticleLoaded(response.data);
          }

          if (response.data.error || !response.data.content) {
            // Readability failed (e.g. 403 Forbidden), fallback to iframe but KEEP the UI Matrix above it
            setIframeMode(true);
            setArticleData(prev => ({ 
              ...prev, 
              targetUrl: response.data.targetUrl || newsItem.link,
              impactMatrix: response.data.impactMatrix // Retain the generated matrix
            }));
          } 
          
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to parse article", err);
          // Network fail, fallback to iframe directly from frontend if possible
          setIframeMode(true);
          setArticleData({ targetUrl: newsItem.link });
          setLoading(false);
        }
      }
    };

    fetchArticle();

    return () => {
      isMounted = false;
    };
  }, [newsItem.link, newsItem.country, newsItem.title]); // Only re-run if the actual article identity changes, preventing infinite loops

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-2xl p-4 sm:p-8"
    >
      <div className="relative w-full max-w-5xl h-full max-h-[90vh] bg-neutral-900 border border-neutral-800/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Voyager Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-800/60 bg-neutral-900/50 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <Orbit className="text-blue-500 w-5 h-5 animate-[spin_10s_linear_infinite]" />
            <span className="text-xs font-mono text-neutral-400 uppercase tracking-[0.2em]">Voyager Deep-Space Comm / Uplink Active</span>
          </div>
          <div className="flex items-center gap-2">
            <a 
              href={newsItem.link} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-2 text-neutral-400 hover:text-white transition-colors bg-neutral-800/50 hover:bg-neutral-800 rounded-full"
              title="Open Original Source"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button 
              onClick={onClose}
              className="p-2 text-neutral-400 hover:text-red-400 transition-colors bg-neutral-800/50 hover:bg-red-500/10 rounded-full ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto scrollbar-hide relative">
          
          {loading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <Cpu className="w-12 h-12 text-blue-500/50 animate-pulse mb-6" />
              <div className="flex flex-col items-center gap-2">
                <div className="h-1 w-48 bg-neutral-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ x: "-100%" }} 
                    animate={{ x: "100%" }} 
                    transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                    className="h-full bg-blue-500 w-1/2 rounded-full"
                  />
                </div>
                <p className="font-mono text-xs text-blue-400/80 uppercase tracking-widest mt-2">
                  Intercepting Data Packets...
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
              <ShieldAlert className="w-16 h-16 text-red-500/50 mb-6" />
              <h2 className="text-2xl font-bold text-neutral-200 mb-2">Transmission Blocked</h2>
              <p className="text-neutral-400 max-w-md mx-auto mb-8 leading-relaxed">
                {error}
              </p>
              <a 
                href={articleData?.targetUrl || newsItem.link} 
                target="_blank" 
                rel="noopener noreferrer"
                className="px-6 py-3 bg-red-500/10 text-red-400 border border-red-500/30 rounded-full font-medium tracking-wide hover:bg-red-500 hover:text-white transition-all duration-300 flex items-center gap-2"
              >
                Access External Terminal <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : iframeMode ? (
            <div className="flex-1 w-full flex flex-col relative h-full">
              
              {/* If we have the Impact Matrix, show it at the top even in iframe mode! */}
              {articleData?.impactMatrix && (
                <div className="p-8 md:p-12 lg:px-20 max-w-4xl mx-auto w-full shrink-0">
                  <header className="mb-8">
                    <h1 className="text-3xl font-bold text-white leading-tight mb-4">
                      {articleData?.title || newsItem.title}
                    </h1>
                  </header>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 backdrop-blur-sm relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 pointer-events-none" />
                    
                    {/* The Spark */}
                    <div className="space-y-3 relative z-10">
                      <div className="flex items-center gap-2 text-red-400 font-mono text-sm uppercase tracking-widest">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        The Spark
                      </div>
                      <p className="text-neutral-200 leading-relaxed font-medium">
                        {articleData.impactMatrix.spark}
                      </p>
                    </div>

                    {/* Key Players */}
                    <div className="space-y-3 relative z-10">
                      <div className="flex items-center gap-2 text-emerald-400 font-mono text-sm uppercase tracking-widest">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Key Entities
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {articleData.impactMatrix.players.map((player: string, idx: number) => (
                          <span key={idx} className="px-3 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-lg text-sm font-medium">
                            {player}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* External Iframe Content below the Matrix */}
              <div className="flex-1 bg-white relative min-h-[500px] w-full border-t border-neutral-800">
                <iframe
                  src={`http://localhost:3001/api/proxy?url=${encodeURIComponent(articleData?.targetUrl || newsItem.link)}`}
                  className="w-full h-full border-none"
                  title="External News Viewer"
                  sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
                />
              </div>
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.5 }}
              className="p-8 md:p-12 lg:px-20 max-w-4xl mx-auto"
            >
              <header className="mb-10">
                <div className="flex items-center gap-3 mb-6 text-sm">
                  <span className="px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full font-mono uppercase tracking-wider">
                    {articleData?.siteName || newsItem.source}
                  </span>
                  <span className="text-neutral-500 font-mono">
                    {new Date(newsItem.pubDate).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                
                <h1 className="text-3xl md:text-5xl font-bold text-white leading-tight mb-6">
                  {articleData?.title || newsItem.title}
                </h1>
                
                {articleData?.byline && (
                  <p className="text-neutral-400 font-medium text-lg border-l-2 border-blue-500 pl-4 py-1">
                    By {articleData.byline}
                  </p>
                )}
              </header>

              {articleData?.impactMatrix && (
                <div className="mb-12 grid grid-cols-1 md:grid-cols-2 gap-6 bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 md:p-8 backdrop-blur-sm relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 pointer-events-none" />
                  
                  {/* The Spark */}
                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center gap-2 text-red-400 font-mono text-sm uppercase tracking-widest">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      The Spark
                    </div>
                    <p className="text-neutral-200 leading-relaxed font-medium">
                      {articleData.impactMatrix.spark}
                    </p>
                  </div>

                  {/* Key Players */}
                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center gap-2 text-emerald-400 font-mono text-sm uppercase tracking-widest">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Key Entities Involved
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {articleData.impactMatrix.players.map((player: string, idx: number) => (
                        <span key={idx} className="px-3 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-lg text-sm font-medium">
                          {player}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Global Ripple */}
                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center gap-2 text-blue-400 font-mono text-sm uppercase tracking-widest">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      Global Ripple Effect
                    </div>
                    <p className="text-neutral-300 leading-relaxed text-sm">
                      {articleData.impactMatrix.ripple}
                    </p>
                  </div>

                  {/* The History */}
                  <div className="space-y-3 relative z-10">
                    <div className="flex items-center gap-2 text-amber-400 font-mono text-sm uppercase tracking-widest">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      Historical Context
                    </div>
                    <p className="text-neutral-400 leading-relaxed text-sm italic border-l-2 border-amber-500/30 pl-3">
                      {articleData.impactMatrix.history}
                    </p>
                  </div>
                </div>
              )}

              {articleData?.image && (
                <div className="mb-12 rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 shadow-2xl">
                  <img 
                    src={articleData.image} 
                    alt="Cover" 
                    className="w-full h-auto object-cover max-h-[500px]"
                    loading="lazy"
                  />
                </div>
              )}

              <div className="prose prose-invert prose-lg prose-blue max-w-none prose-img:rounded-xl prose-a:text-blue-400 hover:prose-a:text-blue-300 prose-headings:text-neutral-100 prose-p:text-neutral-300 prose-p:leading-relaxed">
                {articleData?.content ? (
                  <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(articleData.content) }} />
                ) : (
                  <p className="text-neutral-400 italic">No readable content could be extracted from this source.</p>
                )}
              </div>
            </motion.div>
          )}

        </div>

        {/* Bottom Navigation */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-neutral-800/60 bg-neutral-900/80 backdrop-blur-md">
          <button
            onClick={() => onNavigate(allNews[currentIndex - 1])}
            disabled={!hasPrev}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition-all ${
              hasPrev ? 'bg-neutral-800 text-white hover:bg-neutral-700' : 'bg-neutral-800/30 text-neutral-600 cursor-not-allowed'
            }`}
          >
            <ChevronLeft className="w-4 h-4" /> Previous File
          </button>
          
          <button
            onClick={onClose}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-medium tracking-wide transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)]"
          >
            Return to Earth
          </button>

          <button
            onClick={() => onNavigate(allNews[currentIndex + 1])}
            disabled={!hasNext}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium transition-all ${
              hasNext ? 'bg-neutral-800 text-white hover:bg-neutral-700' : 'bg-neutral-800/30 text-neutral-600 cursor-not-allowed'
            }`}
          >
            Next File <ChevronRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </motion.div>
  );
}