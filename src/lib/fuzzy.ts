function levenshtein(a: string, b: string): number {
  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

export function checkAnswer(userAnswer: string, correctAnswer: string): boolean {
  const normalize = (s: string) => 
    s.toLowerCase().trim().replace(/[^a-z0-9\s]/g, '');

  const user = normalize(userAnswer);
  const correct = normalize(correctAnswer);

  // Exact match
  if (user === correct) return true;

  // Fuzzy match (allow 1 character difference for typos)
  const maxDistance = Math.max(1, Math.ceil(correct.length * 0.1));
  if (levenshtein(user, correct) <= maxDistance) return true;

  // Check base forms (e.g., "startle" vs "startled")
  const variants = [
    correct,
    correct + 'ed',
    correct + 'd',
    correct + 'ing',
    correct.replace(/ed$/, ''),
    correct.replace(/ing$/, ''),
  ];

  return variants.some(v => normalize(v) === user);
}