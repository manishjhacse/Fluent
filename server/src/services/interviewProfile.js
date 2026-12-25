// Store only professional context. Contact details, grades and resume feedback
// aren't needed for question generation.
function clean(value, limit = 100) {
  if (typeof value !== 'string') return '';
  return value.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+|\+?\d[\d ().-]{7,}\d/gi, '')
    .replace(/\s+/g, ' ').trim().slice(0, limit);
}

function list(values, limit) {
  return [...new Set((Array.isArray(values) ? values : []).map(v => clean(v, 60)).filter(Boolean))].slice(0, limit);
}

export function interviewSummary({ skills, projects = [], experience = [] }) {
  return {
    skills: list(skills, 40),
    projects: projects.filter(Boolean).map(p => ({
      title: clean(p.title), technologies: list(p.technologies, 10), description: clean(p.description, 420),
    })).filter(p => p.title || p.description).slice(0, 10),
    experience: experience.filter(Boolean).map(e => ({
      role: clean(e.role), company: clean(e.company), duration: clean(e.duration),
      description: clean(e.description, 480),
    })).filter(e => e.role || e.company || e.description).slice(0, 10),
  };
}

export function candidateContext(resume, profile, skills, role) {
  const source = resume?.interviewSummary || (resume && interviewSummary(resume));
  const extra = interviewSummary({ projects: profile?.projects, experience: profile?.experience, skills });
  const keywords = role.toLowerCase().match(/[a-z0-9+#]{3,}/g) || [];
  const relevance = item => keywords.filter(word => JSON.stringify(item).toLowerCase().includes(word)).length;
  const rank = items => [...items].sort((a, b) => relevance(b) - relevance(a));
  const projects = rank(source?.projects?.length ? source.projects : extra.projects);
  const seen = new Set();
  return {
    skills: list([...(source?.skills || []), ...extra.skills], 40),
    projects: projects.filter(p => {
      const key = (p.title || p.description).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
    experience: rank(source?.experience?.length ? source.experience : extra.experience),
  };
}
