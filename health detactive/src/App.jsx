import { useState } from "react";
import DiseaseCard from "./components/DiseaseCard.jsx";
import { diseasesData } from "./utils/data.js";
import { matchSymptoms } from "./utils/matcher.js";
import { fetchHospitals } from "./utils/fetchHospitals.js";

import './App.css';

const allSymptoms = Array.from(new Set(diseasesData.flatMap(d => d.symptoms))).sort();

export default function App() {
  const [input, setInput] = useState("");
  const [results, setResults] = useState([]);
  const [notification, setNotification] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [doctorAdvice, setDoctorAdvice] = useState(null);

  const handleSearch = () => {
    const userSymptoms = input
      .toLowerCase()
      .split(/,|\band\b/i)
      .map(s => s.trim())
      .filter(Boolean);

    if (userSymptoms.length < 3) {
      setNotification("⚠️ Please enter at least 3 symptoms for accurate detection.");
      setResults([]);
      setDoctorAdvice(null);
      return;
    }

    setNotification("");
    setDoctorAdvice(null);

    const { highConfidence, lowConfidence } = matchSymptoms(
      userSymptoms.join(", "),
      diseasesData,
      0.6,
      70
    );

    const combined = [...highConfidence, ...lowConfidence].filter(d => d.matchPercent > 0);
    combined.sort((a, b) => b.matchPercent - a.matchPercent);
    const top3 = combined.slice(0, 3);

    if (top3.length) {
      setResults(top3);
      setNotification(`✅ Top ${top3.length} relevant diseases based on your symptoms:`);

      // Check if any dangerous diseases found
      // Check if any dangerous diseases with >80% match found
const dangerous = top3.find(
  d => d.category === "dangerous" && d.matchPercent > 80
);

    if (dangerous) {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      const hospitals = await fetchHospitals(lat, lon);

      setDoctorAdvice({
        disease: dangerous.name,
        specialists: dangerous.specialists,
        hospitals: hospitals.length
          ? hospitals.map(h => `${h.name} - ${h.address}`)
          : ["⚠️ No hospitals found within 7km"]
      });
    });
  } else {
    setDoctorAdvice({
      disease: dangerous.name,
      specialists: dangerous.specialists,
      hospitals: ["⚠️ Location not available"]
    });
  }
}

    } else {
      setResults([]);
      setNotification("❌ No matching disease found. Try adding more symptoms.");
    }
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  const handleSymptomClick = (symptom) => {
    const current = input.split(/,|\band\b/i).map(s => s.trim()).filter(Boolean);
    if (!current.includes(symptom)) {
      current.push(symptom);
      setInput(current.join(", "));
    }
  };

  return (
    <div className="app-container">
      <h1 className="app-title">💉 Health Detective</h1>

      <div className="search-container">
        <input
          type="text"
          placeholder="Enter your symptoms..."
          value={input}
          onChange={e => setInput(e.target.value)}
        />
        <button onClick={toggleSidebar} className="sidebar-toggle">Symptoms</button>
      </div>

      <button onClick={handleSearch} className="search-btn">Search</button>

      {notification && <p className="notification">{notification}</p>}

      {sidebarOpen && (
        <div className="sidebar">
          <h2>Select Symptoms</h2>
          <div className="symptom-list">
            {allSymptoms.map(s => (
              <button key={s} onClick={() => handleSymptomClick(s)}>{s}</button>
            ))}
          </div>
        </div>
      )}

      <div className="results-grid">
        {results.length
          ? results.map(d => <DiseaseCard key={d.name} disease={d} />)
          : !notification && <p style={{ color: "#f0f0f0" }}>No matching disease found</p>}
      </div>

      {doctorAdvice && (
        <div className="doctor-advice">
          <h2>⚠️ Urgent Medical Advice</h2>
          <p>
            Your symptoms may indicate <strong>{doctorAdvice.disease}</strong>, which is classified as <span style={{ color: "red" }}>dangerous</span>.
          </p>
          <p>Please consult a doctor immediately.</p>
          <h3>Specialists:</h3>
<ul>
  {doctorAdvice.specialists.map((s, i) => <li key={i}>{s}</li>)}
</ul>
<h3>Nearby Hospitals:</h3>
<ul>
  {doctorAdvice.hospitals.map((h, i) => <li key={i}>{h}</li>)}
</ul>
        </div>
      )}
    </div>
  );
}
