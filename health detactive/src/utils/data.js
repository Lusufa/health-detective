import diseasesJson from '../data/indian_diseases.json';

export const diseasesData = Object.entries(diseasesJson).map(([name, info]) => ({
  name,
  description: info.description,
  symptoms: (info.symptoms || []).map(s => s.toLowerCase()),
  precautions: info.precautions || [],
  medications: info.medications || [],
  homeRemedies: info.homeRemedies || [],
  category: info.category || "milder",   // default if not provided
  // 👇 make sure these are arrays
  specialists: Array.isArray(info.specialist) ? info.specialist : [info.specialist || "General Physician"],
  hospitals: info.hospitals || []   // safe fallback (even if not in JSON yet)
}));
