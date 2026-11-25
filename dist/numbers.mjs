export function joinNumbers(words) {
  const result = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const previous = result.at(-1);
    const suffix = word.text.trim();
    if (previous && /^[$₹£€+-]?\d[\d,.]*$/.test(previous.text.trim()) &&
        word.timestamp[0] - previous.timestamp[1] <= 0.38) {
      let end = word;
      let combined = suffix;
      if (/^[,.]$/.test(suffix) && words[i + 1] &&
          words[i + 1].timestamp[0] - word.timestamp[1] <= 0.38) {
        combined += words[i + 1].text.trim();
        end = words[i + 1];
      }
      if (/^(?:,\d{2,3}|\.\d+)(?:,\d{2,3})*(?:\.\d+)?[%!?.,]?$/.test(combined) ||
          (/,$/.test(previous.text) && /^\d{2,3}$/.test(combined))) {
        previous.text += combined;
        previous.timestamp = [previous.timestamp[0], Math.max(previous.timestamp[1], end.timestamp[1])];
        if (end !== word) i++;
        continue;
      }
    }
    result.push({...word, text:word.text.trim()});
  }
  return result;
}
