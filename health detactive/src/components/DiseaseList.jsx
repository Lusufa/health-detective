import React, { useState, useEffect } from "react";
import DiseaseCard from "./DiseaseCard.jsx";
import diseasesData from "../data/indian_diseases";
import { matchSymptoms } from "../utils/matcher";

export default function DiseaseList({ userInput, topN = 3 }) {
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!userInput || userInput.trim().length === 0) {
      setResults([]);
      return;
    }

    // Convert user input to a string if it's an array
    const inputString = Array.isArray(userInput) ? userInput.join(", ") : userInput;

    // Ensure diseasesData is an array with 'name' included
    const diseaseArray = Array.isArray(diseasesData)
      ? diseasesData
      : Object.entries(diseasesData).map(([name, data]) => ({ name, ...data }));

    // Match symptoms using your fuzzy matcher
    const { highConfidence, lowConfidence } = matchSymptoms(inputString, diseaseArray, 0.5, 50, topN);

    // Combine high and low confidence matches
    const combined = [...highConfidence, ...lowConfidence].filter(d => d.matchPercent > 0);

    // Take top N matches
    setResults(combined.slice(0, topN));
  }, [userInput, topN]);

  if (!results.length) {
    return <p style={{ color: "#f0f0f0" }}>No matching diseases</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
      {results.map(d => (
        <DiseaseCard key={d.name} disease={d} />
      ))}
    </div>
  );
}
