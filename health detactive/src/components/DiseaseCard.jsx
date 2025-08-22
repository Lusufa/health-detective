import React from "react";

export default function DiseaseCard({ disease }) {
  return (
    <>
      {/* Main Card: Name, Description, Symptoms, Precautions */}
      <div className="disease-card main-card">
        <h2>{disease.name}</h2>
        <p><strong>Description:</strong> {disease.description}</p>
        <p><strong>Symptoms:</strong> {disease.symptoms.join(", ")}</p>
        <p><strong>Precautions:</strong> {disease.precautions.join(", ")}</p>
        <p className="match-percent">Match: {Math.round(disease.matchPercent)}%</p>
      </div>

      {/* Medication Card */}
      {disease.medications && disease.medications.length > 0 && (
        <div className="disease-card meds-card">
          <h3>Medications</h3>
          <ul>
            {disease.medications.map((med, i) => (
              <li key={i}>{med}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Home Remedies Card */}
      {disease.homeRemedies && disease.homeRemedies.length > 0 && (
        <div className="disease-card remedies-card">
          <h3>Home Remedies</h3>
          <ul>
            {disease.homeRemedies.map((remedy, i) => (
              <li key={i}>{remedy}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
