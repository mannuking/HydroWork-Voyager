import { useState, useEffect, useRef } from 'react';
import Globe from 'react-globe.gl';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { Loader2, X, AlertCircle } from 'lucide-react';
import ArticleView from './ArticleView';

export default function GlobeView() {
  const globeEl = useRef<any>(null);
  const [countries, setCountries] = useState<any>({ features: [] });
  const [hoverD, setHoverD] = useState<any>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [news, setNews] = useState<any[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);
  const [arcsData, setArcsData] = useState<any[]>([]);
  const [countriesGeo, setCountriesGeo] = useState<any[]>([]);
  const [tensionMap, setTensionMap] = useState<Record<string, number>>({});

  useEffect(() => {
    // Load country polygons geojson
    fetch('https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson')
      .then(res => res.json())
      .then(data => {
        setCountries(data);
        setCountriesGeo(data.features);
      });

    // Fetch Global Tension Heatmap Data
    axios.get('http://localhost:3001/api/global-tension')
      .then(res => {
        setTensionMap(res.data);
      })
      .catch(err => console.error("Failed to load global tension", err));
  }, []);

  const fetchNews = async (countryName: string) => {
    // Map full names to short names for our query
    const mappedName = countryName === 'United States of America' ? 'USA' : countryName;
    setLoadingNews(true);
    setError(null);
    setNews([]);
    
    try {
      const response = await axios.get(`http://localhost:3001/api/news/${mappedName}`);
      setNews(response.data.news);
    } catch (err) {
      console.error('Failed to load news:', err);
      setError('Could not retrieve real-time data for this region.');
    } finally {
      setLoadingNews(false);
    }
  };

  const handleCountryClick = (polygon: any) => {
    const countryName = polygon.properties.ADMIN;
    
    // Animate camera to clicked country
    if (globeEl.current) {
      globeEl.current.pointOfView({ lat: polygon.properties.LABEL_Y, lng: polygon.properties.LABEL_X, altitude: 1.5 }, 1000);
    }

    setSelectedCountry(countryName);
    setSelectedArticle(null); // Clear active article on new country selection
    setArcsData([]); // Clear old arcs
    fetchNews(countryName);
  };

  // Callback from ArticleView when an article and its matrix is loaded
  const handleArticleLoaded = (articleData: any) => {
    if (!articleData?.impactMatrix?.players || !selectedCountry) return;

    const sourceCountry = countriesGeo.find((f: any) => 
      f.properties.ADMIN.toLowerCase() === selectedCountry.toLowerCase() ||
      f.properties.SOVEREIGNT.toLowerCase() === selectedCountry.toLowerCase()
    );

    if (!sourceCountry) return;

    const newArcs: any[] = [];
    const players = articleData.impactMatrix.players;

    players.forEach((player: string) => {
      if (player.toLowerCase() === selectedCountry.toLowerCase()) return;
      
      const targetCountry = countriesGeo.find((f: any) => 
        f.properties.ADMIN.toLowerCase().includes(player.toLowerCase()) ||
        f.properties.SOVEREIGNT.toLowerCase().includes(player.toLowerCase())
      );

      if (targetCountry && targetCountry.properties.LABEL_Y && targetCountry.properties.LABEL_X) {
        newArcs.push({
          startLat: sourceCountry.properties.LABEL_Y,
          startLng: sourceCountry.properties.LABEL_X,
          endLat: targetCountry.properties.LABEL_Y,
          endLng: targetCountry.properties.LABEL_X,
          color: ['#ef4444', '#3b82f6'] // Red to Blue gradient
        });
      }
    });

    setArcsData(newArcs);
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden font-sans">
      
      {/* 3D Globe View */}
      <Globe
        ref={globeEl}
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
        
        polygonsData={countries.features}
        polygonAltitude={(d: any) => (d === hoverD ? 0.08 : 0.04)}
        polygonCapColor={(d: any) => {
          if (d === hoverD) return 'rgba(56, 189, 248, 0.8)'; // Hover bright blue

          const countryName = d.properties.ADMIN;
          
          // Match country to tension map (basic string match)
          let score = 0;
          for (const key in tensionMap) {
             if (countryName.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(countryName.toLowerCase())) {
                score += tensionMap[key];
             }
          }

          if (score < -0.1) {
            // Negative sentiment / High Tension -> Red/Orange gradient based on intensity
            const intensity = Math.min(Math.abs(score) * 0.5, 0.9);
            return `rgba(239, 68, 68, ${intensity + 0.1})`; // Red scale
          } else if (score > 0.1) {
            // Positive sentiment / Stable -> Green/Teal
            const intensity = Math.min(score * 0.5, 0.7);
            return `rgba(16, 185, 129, ${intensity + 0.1})`; // Emerald scale
          }
          
          return 'rgba(15, 23, 42, 0.3)'; // Default dark navy
        }}
        polygonSideColor={() => 'rgba(0,0,0,0.2)'}
        polygonStrokeColor={() => '#111'}
        onPolygonHover={setHoverD}
        onPolygonClick={handleCountryClick}
        
        atmosphereColor="#3b82f6"
        atmosphereAltitude={0.15}

        // Arcs for Ripple Effect
        arcsData={arcsData}
        arcStartLat={(d: any) => d.startLat}
        arcStartLng={(d: any) => d.startLng}
        arcEndLat={(d: any) => d.endLat}
        arcEndLng={(d: any) => d.endLng}
        arcColor={(d: any) => d.color}
        arcDashLength={0.4}
        arcDashGap={0.2}
        arcDashAnimateTime={1500}
        arcStroke={1}
        arcAltitudeAutoScale={0.3}
      />

      {/* Floating Header */}
      <div className="absolute top-0 left-0 w-full p-6 pointer-events-none flex justify-between items-start z-10">
        <div className="pointer-events-auto">
          <h1 className="text-4xl font-extrabold text-white tracking-tight drop-shadow-lg">
            Global<span className="text-red-500">Pulse</span>
          </h1>
          <p className="text-neutral-400 mt-1 font-medium tracking-wide">
            Real-time geopolitical monitoring assistant
          </p>
        </div>
      </div>

      {/* Interactive News Side Panel via Framer Motion */}
      <AnimatePresence>
        {selectedArticle && (
          <ArticleView
            key="article-view"
            newsItem={{...selectedArticle, country: selectedCountry}}
            allNews={news.map(n => ({...n, country: selectedCountry}))}
            onClose={() => {
              setSelectedArticle(null);
              setArcsData([]); // Clear arcs when closing article
            }}
            onNavigate={(item) => setSelectedArticle(item)}
            onArticleLoaded={handleArticleLoaded}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedCountry && (
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute top-0 right-0 h-full w-[450px] bg-neutral-900/90 backdrop-blur-xl border-l border-neutral-800 shadow-2xl p-6 overflow-y-auto z-20"
          >
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-neutral-800">
              <h2 className="text-2xl font-bold text-white flex items-center">
                <span className="w-3 h-3 rounded-full bg-red-500 mr-3 animate-pulse"></span>
                {selectedCountry}
              </h2>
              <button 
                onClick={() => setSelectedCountry(null)}
                className="p-2 hover:bg-neutral-800 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-neutral-400" />
              </button>
            </div>

            {loadingNews ? (
              <div className="flex flex-col items-center justify-center h-64 text-neutral-400">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-4" />
                <p>Intercepting regional intel...</p>
              </div>
            ) : error ? (
              <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-xl flex items-start gap-3 text-red-400">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {news.length === 0 ? (
                  <p className="text-neutral-500 text-center italic mt-10">No major reports detected in this sector.</p>
                ) : (
                  news.map((item, idx) => (
                    <motion.a
                      key={idx}
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setSelectedArticle(item);
                      }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="block p-4 rounded-xl bg-neutral-800/50 hover:bg-neutral-800 transition-colors border border-neutral-800 hover:border-neutral-700 group cursor-pointer"
                    >
                      <h3 className="text-neutral-100 font-medium group-hover:text-blue-400 transition-colors line-clamp-3 leading-snug">
                        {item.title}
                      </h3>
                      <div className="flex items-center justify-between mt-3 text-xs text-neutral-500">
                        <span className="uppercase font-semibold tracking-wider">{item.source}</span>
                        <span>{new Date(item.pubDate).toLocaleDateString()}</span>
                      </div>
                    </motion.a>
                  ))
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legend / Overlay */}
      <div className="absolute bottom-6 left-6 pointer-events-none">
        <div className="bg-neutral-900/80 backdrop-blur-md border border-neutral-800 p-4 rounded-2xl flex flex-col gap-3 shadow-2xl">
          <div className="text-xs font-mono text-neutral-400 uppercase tracking-widest mb-1 border-b border-neutral-800 pb-2">Global Sentiment Heatmap</div>
          
          <div className="flex items-center gap-3 text-sm text-neutral-300">
            <div className="w-5 h-5 rounded bg-red-500/60 border border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
            High Tension / Conflict Zone
          </div>
          
          <div className="flex items-center gap-3 text-sm text-neutral-300">
            <div className="w-5 h-5 rounded bg-emerald-500/60 border border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
            Stable / Positive Developments
          </div>
          
          <div className="flex items-center gap-3 text-sm text-neutral-300">
            <div className="w-5 h-5 rounded bg-slate-900/50 border border-slate-700"></div>
            Neutral / No Current Intel
          </div>
        </div>
      </div>
    </div>
  );
}
