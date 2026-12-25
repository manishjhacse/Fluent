export const sessionMinutes = { easy: 20, medium: 30, hard: 45 };

export function sessionSize(type, difficulty) {
  if (type === 'coding') return { easy: 3, medium: 4, hard: 5 }[difficulty];
  return difficulty === 'hard' ? 10 : 7;
}

const exercises = [
  'Write a function that removes duplicate IDs from a list while preserving their first appearance.',
  'Write a function that finds the first non-repeating character in a string, returning null if none exists.',
  'Write a function that merges overlapping time intervals given as start and end pairs.',
  'Write a function that returns the indices of two numbers that add up to a target, or an empty list.',
  'Write a function that returns the length of the longest substring without repeating characters.',
  'Write a function that checks whether parentheses in a string are balanced, ignoring other characters.',
];

function coding(index) {
  return {
    stage: 'Coding', kind: 'coding', fallback: exercises[index],
    focus: 'Set a fresh, self-contained task related to the role. Focus on ' +
      ['data transformation', 'strings and lookups', 'intervals and sorting', 'efficient search', 'sliding windows', 'stacks'][index] + '.',
  };
}

function project(item, second) {
  const name = item.title || 'your project';
  return {
    stage: 'Project', kind: 'conceptual', anchor: item.title,
    focus: 'Ask about this specific project by name. Use one actual detail. ' + JSON.stringify(item) +
      (second ? ' Explore validation, failure handling or a design trade-off.' : ' Explore what the candidate personally implemented.'),
    fallback: second ? `How did you verify that ${name} worked for its intended users?` :
      `What was the most important design decision you personally made on ${name}?`,
  };
}

export function questionSlot({ type, countIndex: i, difficulty, totalQuestions = sessionSize(type, difficulty), role, projects = [], experience = [], skills = [] }) {
  if (type === 'coding') return coding(i);
  const hybrid = type === 'hybrid';
  const job = experience[0];
  const skill = skills[0] || 'a tool you know well';
  const technical = {
    stage: 'Technical', kind: 'conceptual', focus: 'Test one role-specific fundamental with a practical example.',
    fallback: `What problem does ${skill} solve, and when would you choose another approach?`,
  };
  const debugging = {
    stage: 'Troubleshooting', kind: 'scenario', focus: 'Ask for a practical diagnosis of an unexpected change in a role-specific metric.',
    fallback: 'A key performance metric drops after a release. What would you investigate first?',
  };
  const tradeoff = {
    stage: 'Design', kind: 'scenario', focus: 'Explore a fresh design decision with a concrete constraint.',
    fallback: 'How would you adapt a solution built for a small team to support thousands of daily users?',
  };
  const work = job && {
    stage: 'Experience', kind: 'behavioral', anchor: job.company || job.role,
    focus: 'Ask about a real responsibility, challenge or outcome in this position. Name the employer or role. ' + JSON.stringify(job),
    fallback: `During your time ${job.company ? 'at ' + job.company : job.role ? 'as ' + job.role : 'in your previous role'}, how did you know your work was effective?`,
  };
  const rounds = [
    { stage: 'Introduction', kind: 'conceptual', focus: 'Invite a brief introduction and motivation for this role. Save the project details for later.',
      fallback: `Could you introduce yourself and tell me what drew you to the ${role} role?` },
    projects[0] ? project(projects[0], false) : {
      stage: 'Practical experience', kind: 'behavioral', focus: 'Invite an example from study, practice or work without assuming employment.',
      fallback: 'What is something you have built or practised recently that helped you prepare for this role?',
    },
    work || (projects[1] ? project(projects[1], true) : {
      stage: 'Learning', kind: 'behavioral', focus: 'Ask about learning a skill or overcoming an obstacle while studying or building something.',
      fallback: 'Tell me about a difficult skill you learned independently. How did you check your progress?',
    }),
    technical,
    hybrid ? coding(0) : debugging,
    projects[work ? 1 : 2] ? project(projects[work ? 1 : 2], true) :
      projects.length === 1 ? project(projects[0], true) : tradeoff,
    { stage: 'Technical', kind: 'conceptual', focus: 'Assess a second, distinct technical skill or ask about testing and reliability.',
      fallback: 'How would you decide what to test first when preparing a feature for release?' },
    hybrid ? coding(1) : { stage: 'Design', kind: 'scenario', focus: 'Explore prioritisation under a tight time constraint.',
      fallback: 'A key requirement changes a day before launch. What would you prioritise?' },
    { stage: 'Scenario', kind: 'scenario', focus: 'Present a workplace scenario involving ambiguity or conflicting requirements.',
      fallback: 'Two stakeholders disagree on what success looks like. How would you resolve it?' },
    { stage: 'Collaboration', kind: 'behavioral', focus: 'Close with a fresh question about ownership, feedback or teamwork. Accept examples from study or personal projects.',
      fallback: 'Tell me about a time feedback changed your approach. What did you do differently?' },
  ];
  // Keep the closing conversation and separate both coding exercises in short sessions.
  if (totalQuestions === 7) {
    const order = hybrid ? [0, 1, 2, 4, 6, 7, 9] : [0, 1, 2, 3, 4, 5, 9];
    return rounds[order[i]];
  }
  return rounds[i];
}

export function fallbackQuestion(context) {
  const { stage, kind, fallback } = questionSlot(context);
  return { stage, type: kind, text: fallback, codeLanguage: kind === 'coding' ? 'javascript' : '' };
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

export function planTurn(slot, index, history) {
  const previous = history.at(-1);
  const answer = previous?.answer?.trim();
  // Only the immediately preceding answer can be probed. Never chain probes.
  const canProbe = ['Technical', 'Design', 'Troubleshooting'].includes(slot.stage) && index > 0 &&
    !previous?.isFollowUp && Boolean(answer && answer.length >= 24);
  const focus = slot.focus;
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
