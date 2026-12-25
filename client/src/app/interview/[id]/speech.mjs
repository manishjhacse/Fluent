// Prefer Indian English neural voices, then other Indian English voices.
export function interviewerVoice(voices) {
  const english = voices.filter(v => /^en\b/i.test(v.lang.replace('_', '-')));
  const indian = english.filter(v => /^en[-_]IN\b/i.test(v.lang) || /\bIndia(n)?\b/i.test(v.name));
  return indian.find(v => /natural|neural|premium|enhanced/i.test(v.name))
    || indian[0] || english.find(v => v.default) || english[0];
}

export function spokenQuestion(text) {
  return text.replace(/[\x60*_#]/g, ' ')
    .replace(/\b(Node|Next|React|Vue|Express)\.js\b/gi, '$1 J S')
    .replace(/C\+\+/g, 'C plus plus')
    .replace(/\b(API|SQL|HTTP|HTTPS|HTML|CSS|JWT|RESTful API|UI|UX|AWS|JS|JSX|SDK|CLI|URL|SSR|CSR|DNS|DB)\b/g,
      term => term === 'RESTful API' ? 'RESTful A P I' : term.split('').join(' '))
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ').trim();
}

const technical = /\b(?:react|javascript|typescript|python|java|redux|node\.?js|next\.?js|mongodb|postgresql|sql|mysql|docker|kubernetes|api|jwt|html|css|aws|azure|graphql|redis|websocket|oauth|git|github|django|flutter|angular|vue|cache|async|promises?|hooks?|middleware|latency|backend|frontend)\b/gi;

export function vocabulary(context) {
  return new Set(context.toLowerCase().match(technical) || []);
}

// Only select words actually returned by the recognizer. Do not rewrite answers.
export function bestTranscript(result, terms) {
  const first = result[0];
  if (!result.isFinal || result.length < 2 || !first.confidence) return first;
  const score = alt => {
    const hits = [...vocabulary(alt.transcript)].filter(t => terms.has(t)).length;
    return alt.confidence + Math.min(2, hits) * 0.04;
  };
  return Array.from(result).reduce((best, alt) =>
    alt.confidence > 0 && score(alt) > score(best) ? alt : best, first);
}
