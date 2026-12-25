// The server chooses the response mode. The model chooses the subject.
export function questionKind(type, index) {
  if (type === 'coding') return 'coding';
  if (type === 'hybrid') return index % 2 ? 'coding' : ['conceptual', 'scenario', 'behavioral'][index / 2];
  return ['conceptual', 'scenario', 'conceptual', 'behavioral', 'scenario', 'conceptual'][index];
}

const exercises = [
  'Write a function that removes duplicates from a list of IDs while keeping the first occurrence of each ID.',
  'Write a function that returns the first non-repeating character in a string, or null if there is none.',
  'Write a function that merges overlapping time intervals given as start and end pairs.',
  'Write a function that finds two distinct indices whose values add up to a target, or returns an empty list.',
  'Write a function that checks whether the parentheses in a string are balanced, ignoring other characters.',
  'Write a function that returns the length of the longest substring without repeated characters.',
];

export function fallbackQuestion({ type, countIndex: i, role, projects, skills }) {
  const kind = questionKind(type, i);
  const project = projects?.find(p => p.title?.trim())?.title.trim().slice(0, 80);
  const topic = skills?.[0] || 'a tool you use often';
  const prompts = [
    project ? `What was one decision you made on ${project} that relates to the ${role} role?` :
      `Which project best shows your readiness for the ${role} role, and what did you contribute?`,
    `A recent change has slowed down a feature you own as a ${role}. How would you isolate the cause?`,
    type === 'hybrid' ? 'A release is due today and a customer reports an intermittent failure. How would you decide whether to ship?' :
      `What trade-off have you faced when working with ${topic}?`,
    'Tell me about a time feedback changed a technical decision you made. What happened next?',
    type === 'hybrid' ? 'Tell me about a time you had to explain a technical trade-off to a teammate. How did you reach a decision?' :
      'A bug only appears in production. How would you investigate it without disrupting users?',
    `When would you choose an alternative to ${topic}, and why?`,
  ];
  return { type: kind, text: kind === 'coding' ? exercises[i] : prompts[i], codeLanguage: kind === 'coding' ? 'javascript' : '' };
}

export function validateQuestion(question, kind) {
  const text = question?.text?.trim();
  const coding = kind === 'coding';
  if (!text || (question.type === 'coding') !== coding ||
      (!coding && (question.codeSnippet?.trim() || /\b(?:write|implement|code|build|create)\s+(?:(?:a|an|the|some|following|simple|javascript|python)\s+)*(?:function|program|class|algorithm|code|method|script)\b|\x60\x60\x60/i.test(text)))) {
    throw new Error('Generated question does not match the planned response mode.');
  }
  return {
    text, type: kind,
    expectedTopics: Array.isArray(question.expectedTopics) ? question.expectedTopics.filter(t => typeof t === 'string') : [],
    codeSnippet: coding && typeof question.codeSnippet === 'string' ? question.codeSnippet : '',
    codeLanguage: coding ? question.codeLanguage || 'javascript' : '',
  };
}

export function planTurn(kind, index, history) {
  const previous = history.at(-1);
  const answer = previous?.answer?.trim();
  // Only the immediately preceding answer can be probed. Never chain probes.
  const canProbe = kind !== 'coding' && index > 0 && index < 4 &&
    !previous?.isFollowUp && Boolean(answer && answer.length >= 24);
  const focus = [
    'Open with a project, experience or responsibility relevant to the role.',
    'Assess a core role-specific skill with a practical problem.',
    'Explore a new technical decision or debugging scenario.',
    'Assess problem solving under constraints or collaboration.',
    'Explore ownership, communication or a delivery decision.',
    'Close with a different applied skill or a realistic design trade-off.',
  ][index];
  return {
    focus, canProbe,
    transcript: history.map((qa, i) => {
      if (canProbe && i === history.length - 1) {
        return 'Last question: ' + qa.question + '\nMost recent answer: ' + answer.slice(0, 1800);
      }
      return 'Already covered, avoid: ' + (qa.topics?.slice(0, 4).join(', ') || qa.question);
    }).join('\n'),
  };
}
