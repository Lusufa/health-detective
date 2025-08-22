export async function fetchHospitals(lat, lon) {
  const radius = 7000; // 7 km
  const query = `
    [out:json];
    node["amenity"="hospital"](around:${radius},${lat},${lon});
    out;
  `;

  try {
    const url = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(query);
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch hospitals");
    const data = await res.json();

    return data.elements.map(h => ({
      id: h.id,
      name: h.tags?.name || "Unnamed Hospital",
      lat: h.lat,
      lon: h.lon,
      address: h.tags?.["addr:full"] || h.tags?.["addr:street"] || "Address not available"
    }));
  } catch (err) {
    console.error("Error fetching hospitals:", err);
    return [];
  }
}
