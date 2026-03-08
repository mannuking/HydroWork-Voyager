import Sentiment from 'sentiment';
import nlp from 'compromise';

const sentimentAnalyzer = new Sentiment();

interface ImpactMatrix {
  spark: string;
  players: string[];
  ripple: string;
  history: string;
  sentiment: number; // For the heatmap
}

export function generateImpactMatrix(text: string, title: string, sourceCountry: string): ImpactMatrix {
  try {
    // Truncate text to avoid NLP engine freezing on massive articles
    const safeText = text ? text.substring(0, 4000) : "";
    const doc = nlp(safeText);
    
    // 1. Extract Key Players (Countries/Organizations)
    const places = doc.places().out('array');
    const orgs = doc.organizations().out('array');
    const people = doc.people().out('array');
    
    // Clean and deduplicate entities
    const uniqueEntities = new Set<string>();
    [...places, ...orgs.slice(0, 3), ...people.slice(0, 2)].forEach(entity => {
      if (entity && entity.length > 2 && entity.toLowerCase() !== sourceCountry.toLowerCase()) {
        uniqueEntities.add(entity.replace(/[^\w\s]/gi, ''));
      }
    });
    
    const players = [sourceCountry, ...Array.from(uniqueEntities)].slice(0, 6); // Max 6 players

    // 2. Determine The Spark
    // Usually the first substantial sentence of the article or the title
    const sentences = doc.sentences().out('array');
    let spark = title || "A major geopolitical event is unfolding.";
    if (sentences.length > 0 && sentences[0].length > 30) {
      spark = sentences[0];
    }

    // 3. Analyze Sentiment for Heatmap/Tension
    const result = sentimentAnalyzer.analyze(safeText);
    const normalizedSentiment = result.comparative; // -5 to 5 typically

    // 4. Determine Global Ripple (Keywords heuristic)
    const lowerText = safeText.toLowerCase();
    let ripple = "This event may shift regional diplomatic relations and alter current trade agreements.";
    
    if (lowerText.includes('oil') || lowerText.includes('gas') || lowerText.includes('energy')) {
      ripple = "Global energy markets could face volatility, potentially impacting fuel prices and supply chains.";
    } else if (lowerText.includes('tech') || lowerText.includes('chip') || lowerText.includes('semiconductor')) {
      ripple = "Technology supply chains are at risk of disruption, affecting electronics manufacturing globally.";
    } else if (lowerText.includes('military') || lowerText.includes('troops') || lowerText.includes('war')) {
      ripple = "Heightened military posturing increases the risk of broader conflict and international sanctions.";
    } else if (lowerText.includes('trade') || lowerText.includes('tariff') || lowerText.includes('economy')) {
      ripple = "International trade flows may be restricted, affecting global GDP and import/export costs.";
    }

    // 5. Provide Historical Context (Region-based heuristic)
    let history = "This region has long been a focal point for international diplomacy and strategic maneuvering.";
    const country = sourceCountry.toLowerCase();
    if (['russia', 'ukraine', 'nato'].some(c => country.includes(c) || lowerText.includes(c))) {
      history = "Tensions in Eastern Europe trace back to the dissolution of the Soviet Union and NATO expansion.";
    } else if (['china', 'taiwan', 'usa', 'united states'].some(c => country.includes(c) || lowerText.includes(c))) {
      history = "The dynamic between superpowers in the Pacific is historically rooted in trade dominance and ideological differences.";
    } else if (['israel', 'palestine', 'iran', 'middle east'].some(c => country.includes(c) || lowerText.includes(c))) {
      history = "The Middle East continues to navigate complex historical borders, religious significance, and energy dependencies.";
    }

    return {
      spark,
      players,
      ripple,
      history,
      sentiment: normalizedSentiment
    };
  } catch (error) {
    console.error("NLP matrix generation failed, returning fallback:", error);
    // Graceful fallback to prevent server crashing
    return {
      spark: title || "A major geopolitical event is unfolding.",
      players: [sourceCountry],
      ripple: "This event may shift regional diplomatic relations and alter current trade agreements.",
      history: "This region has long been a focal point for international diplomacy.",
      sentiment: 0
    };
  }
}
