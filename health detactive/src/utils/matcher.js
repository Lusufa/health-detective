function levenshtein(a, b) {
  const dp = Array(a.length + 1)
    .fill()
    .map(() => Array(b.length + 1).fill(0));

  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], dp[i][j - 1], dp[i - 1][j]);
    }
  }
  return dp[a.length][b.length];
}

function similarity(a, b) {
  if (!a.length || !b.length) return 0;
  const dist = levenshtein(a, b);
  return 1 - dist / Math.max(a.length, b.length);
}

export function matchSymptoms(userInput, diseases, wordThreshold = 0.5, overallThreshold = 50, topN = 3) {
  const userSymptoms = userInput
    .toLowerCase()
    .split(/,|\band\b/i)
    .map(s => s.replace(/[^a-z ]/gi, '').trim())
    .filter(Boolean);

  const dynamicThreshold = userSymptoms.length <= 3 ? 50 : overallThreshold;

  const allMatches = diseases.map(disease => {
    const diseaseSymptoms = disease.symptoms.map(s => s.toLowerCase());
    let matchedSymptoms = [];

    diseaseSymptoms.forEach(ds => {
      const bestSim = Math.max(...userSymptoms.map(us => similarity(us, ds)));
      if (bestSim >= wordThreshold) matchedSymptoms.push(ds);
    });

    const matchPercent = (matchedSymptoms.length / userSymptoms.length) * 100;

    return { ...disease, matchPercent, matchedSymptoms };
  });

  const filteredMatches = allMatches.filter(d => d.matchedSymptoms.length >= 1);

  const highConfidence = filteredMatches
    .filter(d => d.matchPercent >= dynamicThreshold)
    .sort((a, b) => b.matchPercent - a.matchPercent)
    .slice(0, topN);

  const lowConfidence = filteredMatches
    .filter(d => d.matchPercent > 0 && d.matchPercent < dynamicThreshold)
    .sort((a, b) => b.matchPercent - a.matchPercent)
    .slice(0, topN);

  return { highConfidence, lowConfidence };
}
