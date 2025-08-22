import React, { useMemo, useState } from "react";
import diseases from "../data/diseases.json";
import specialistKeywords from "../utils/specialistKeywords";

// Haversine distance (km)
const distKm = (aLat, aLng, bLat, bLng) => {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2) ** 2;
  const s2 = Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s1 + s2));
};

const Popup = ({ open, onClose, children }) => {
  if (!open) return null;
  return (
    <div style={styles.backdrop} onClick={onClose} aria-modal="true" role="dialog">
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {children}
        <button style={styles.closeBtn} onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default function DiseaseAssistant() {
  const [selected, setSelected] = useState("");
  const [nearby, setNearby] = useState([]);
  const [loading, setLoading] = useState(false);
  const info = useMemo(() => (selected ? diseases[selected] : null), [selected]);
  const isDangerous = info?.category === "dangerous";

  const findHospitals = async () => {
    if (!navigator.geolocation) {
      alert("Location access not available. Please enable location.");
      return;
    }
    setLoading(true);
    setNearby([]);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;

      // Overpass query: hospitals + clinics within 7km
      const radius = 7000;
      const query = `
        [out:json][timeout:25];
        (
          node(around:${radius},${latitude},${longitude})["amenity"="hospital"];
          node(around:${radius},${latitude},${longitude})["amenity"="clinic"];
          node(around:${radius},${latitude},${longitude})["amenity"="doctors"];
        );
        out body;
      `.trim();

      try {
        const res = await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
          body: new URLSearchParams({ data: query })
        });
        const data = await res.json();

        const kw = specialistKeywords[info?.specialist] || [];
        const items = (data.elements || [])
          .map((n) => {
            const name = n.tags?.name || "Unnamed facility";
            const addr = [
              n.tags?.["addr:housenumber"],
              n.tags?.["addr:street"],
              n.tags?.["addr:city"]
            ].filter(Boolean).join(", ");
            const specialty = n.tags?.["healthcare:speciality"] || n.tags?.speciality || "";
            const d = distKm(latitude, longitude, n.lat, n.lon);
            const matchScore =
              kw.some(k => name.toLowerCase().includes(k.toLowerCase())) ? 2 :
              kw.some(k => specialty.toLowerCase().includes(k.toLowerCase())) ? 1 : 0;
            return {
              id: `${n.type}/${n.id}`,
              name,
              address: addr || specialty || "—",
              lat: n.lat, lon: n.lon,
              distanceKm: Number(d.toFixed(2)),
              matchScore
            };
          })
          .sort((a, b) => (b.matchScore - a.matchScore) || (a.distanceKm - b.distanceKm))
          .slice(0, 15);

        setNearby(items);
      } catch (e) {
        console.error(e);
        alert("Could not fetch nearby hospitals. Try again.");
      } finally {
        setLoading(false);
      }
    }, (err) => {
      setLoading(false);
      alert("Location permission denied. Enable location and try again.");
    });
  };

  return (
    <div className="card" style={{ maxWidth: 720, width: "100%" }}>
      <h2>Select disease</h2>
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        style={styles.select}
      >
        <option value="" disabled>Select...</option>
        {Object.keys(diseases).map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      {info && (
        <div style={{ marginTop: 12 }}>
          <p style={{ margin: 0 }}>
            <b>Category:</b> {info.category === "dangerous" ? "⚠️ Dangerous" : "🙂 Milder"}
          </p>
          <p style={{ margin: "6px 0 0" }}>
            <b>Recommended specialist:</b> {info.specialist}
          </p>
        </div>
      )}

      <Popup open={Boolean(info && isDangerous)} onClose={() => {}}>
        <h3 style={{ marginTop: 0 }}>⚠️ Urgent advice</h3>
        <p>
          This condition can be serious. Please consult a doctor as soon as possible.
        </p>
        <p style={{ marginTop: 8 }}>
          <b>Specialist:</b> {info?.specialist}
        </p>
        <button onClick={findHospitals} style={styles.primaryBtn} disabled={loading}>
          {loading ? "Finding nearby hospitals..." : "Find hospitals near me"}
        </button>

        {nearby.length > 0 && (
          <div style={{ marginTop: 16, maxHeight: 260, overflow: "auto" }}>
            {nearby.map((h) => (
              <div key={h.id} style={styles.hospitalItem}>
                <div style={{ fontWeight: 600 }}>{h.name}</div>
                <div style={{ fontSize: 13, opacity: 0.8 }}>{h.address}</div>
                <div style={{ fontSize: 12 }}>~ {h.distanceKm} km</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 10, fontSize: 12, opacity: 0.8 }}>
          Tip: If results look generic, open Google Maps and search “{info?.specialist} near me”.
        </div>
      </Popup>

      {info && !isDangerous && (
        <div style={{ marginTop: 14, fontSize: 14, opacity: 0.9 }}>
          This looks generally milder. Rest, fluids, and watch symptoms. If symptoms worsen, see a doctor.
        </div>
      )}
    </div>
  );
}

const styles = {
  select: {
    width: "100%",
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.05)",
    color: "inherit",
    outline: "none"
  },
  primaryBtn: {
    marginTop: 10,
    border: "none",
    borderRadius: 12,
    padding: "10px 14px",
    fontWeight: 600,
    cursor: "pointer",
    background: "linear-gradient(135deg, #06b6d4, #a855f7)",
    color: "#fff",
    boxShadow: "0 0 18px rgba(168,85,247,0.4)"
  },
  backdrop: {
    position: "fixed", inset: 0,
    background: "rgba(0,0,0,0.55)",
    display: "flex", justifyContent: "center", alignItems: "center",
    padding: 16, zIndex: 1000
  },
  modal: {
    width: "100%", maxWidth: 560,
    background: "rgba(20,20,40,0.7)",
    backdropFilter: "blur(14px)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 20,
    boxShadow: "0 0 24px rgba(6,182,212,0.25), 0 0 24px rgba(168,85,247,0.25)"
  },
  closeBtn: {
    marginTop: 12,
    background: "transparent",
    color: "inherit",
    border: "1px solid rgba(255,255,255,0.14)",
    padding: "8px 12px",
    borderRadius: 10,
    cursor: "pointer"
  },
  hospitalItem: {
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    marginBottom: 8
  }
};
