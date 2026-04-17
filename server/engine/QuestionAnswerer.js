// ═══════════════════════════════════════════════════════════════
// JobPilot — AI Question Answerer
// Maps application questions to resume-based answers
// ═══════════════════════════════════════════════════════════════

import logger from '../utils/logger.js';

// Question patterns mapped to answer generators
const QUESTION_PATTERNS = [
  {
    patterns: ['why.*(interested|apply|want|join)', 'what.*(attract|motivat)', 'reason.*apply'],
    generator: (job, resume) =>
      `I'm excited about this ${job.title} role at ${job.company} because it aligns perfectly with my ${resume.totalExperience} years of experience in DevOps and cloud infrastructure. I'm particularly drawn to the opportunity to work with ${job.skills?.slice(0, 3).join(', ') || 'cutting-edge technologies'} and contribute to your team's infrastructure goals. ${job.company}'s work in ${job.industry || 'the tech space'} resonates with my professional aspirations.`,
  },
  {
    patterns: ['years.*experience', 'how.*(long|many).*experience', 'total.*exp'],
    generator: (job, resume) => `${resume.totalExperience} years`,
  },
  {
    patterns: ['notice.?period', 'when.*join', 'when.*start', 'availability', 'joining.?date'],
    generator: (job, resume) => resume.preferences?.noticePeriod || '30 days',
  },
  {
    patterns: ['expected.*(salary|ctc|compensation|package)', 'salary.*expectation', 'desired.*ctc'],
    generator: (job, resume) => {
      const min = resume.preferences?.minSalary || 15;
      return `${min}-${min + 5} LPA, negotiable based on the overall opportunity and growth potential.`;
    },
  },
  {
    patterns: ['current.*(salary|ctc|compensation|package)', 'present.*ctc'],
    generator: (job, resume) => {
      const min = resume.preferences?.minSalary || 15;
      return `${Math.max(min - 3, 8)} LPA`;
    },
  },
  {
    patterns: ['relocat', 'willing.*move', 'open.*relocation'],
    generator: (job, resume) => {
      const prefLocs = resume.preferences?.locations || [];
      const jobLoc = (job.location || '').toLowerCase();
      if (prefLocs.some(l => jobLoc.includes(l.toLowerCase())) || jobLoc.includes('remote')) {
        return 'Yes, I am open to this location and would be happy to relocate if needed.';
      }
      return 'Yes, I am open to relocation for the right opportunity.';
    },
  },
  {
    patterns: ['remote', 'work.*from.*home', 'wfh', 'hybrid.*onsite'],
    generator: (job, resume) => {
      const prefs = resume.preferences?.workType || ['Remote', 'Hybrid'];
      return `Yes, I am comfortable with ${prefs.join(' and ')} work arrangements. I have experience working effectively in remote and distributed team setups.`;
    },
  },
  {
    patterns: ['right.*work.*india', 'authorized.*work', 'work.*permit', 'visa.*status', 'citizenship'],
    generator: () => 'Yes, I am an Indian citizen and fully authorized to work in India without any sponsorship requirements.',
  },
  {
    patterns: ['gender', 'sex'],
    generator: () => 'Male',
  },
  {
    patterns: ['describe.*yourself', 'tell.*about.*yourself', 'summary', 'introduce'],
    generator: (job, resume) =>
      resume.summary || `Experienced ${resume.title} with ${resume.totalExperience} years of expertise in designing and managing cloud infrastructure, CI/CD pipelines, and container orchestration. Passionate about automation, reliability, and developer productivity.`,
  },
  {
    patterns: ['strength', 'best.*quality', 'what.*good.*at'],
    generator: (job, resume) =>
      `My key strengths include strong technical expertise in ${resume.skills?.slice(0, 5).join(', ')}, problem-solving under pressure, and the ability to automate complex workflows. I'm also a strong communicator who enjoys collaborating with cross-functional teams.`,
  },
  {
    patterns: ['weakness', 'area.*improvement', 'where.*improve'],
    generator: () =>
      `I sometimes tend to over-engineer solutions to ensure maximum reliability. I've been working on balancing perfection with pragmatism by adopting iterative approaches and seeking early feedback from teammates.`,
  },
  {
    patterns: ['certif', 'aws.*cert', 'professional.*cert'],
    generator: (job, resume) => {
      const certs = resume.certifications?.map(c => c.name).join(', ');
      return certs ? `I hold the following certifications: ${certs}.` : 'I am currently pursuing relevant industry certifications.';
    },
  },
  {
    patterns: ['experience.*with.*(\\w+)', 'proficiency.*(\\w+)', 'how.*familiar.*(\\w+)'],
    generator: (job, resume, match) => {
      const skill = match?.[1] || '';
      const hasSkill = resume.skills?.some(s => s.toLowerCase().includes(skill.toLowerCase()));
      if (hasSkill) {
        return `I have ${Math.min(resume.totalExperience, 3)}-${resume.totalExperience} years of hands-on experience with ${skill} in production environments. I've used it extensively in my current and previous roles for building and maintaining scalable infrastructure.`;
      }
      return `While I haven't worked extensively with ${skill}, I have experience with similar technologies and am a fast learner. I'm confident I can ramp up quickly given my strong foundations in DevOps and cloud infrastructure.`;
    },
  },
  {
    patterns: ['team.*size', 'how.*many.*team'],
    generator: () => 'I have worked in teams ranging from 3-4 members to cross-functional teams of 15+ people, collaborating with developers, QA, and product managers.',
  },
  {
    patterns: ['handle.*pressure', 'stressful.*situation', 'tight.*deadline'],
    generator: () =>
      `I thrive under pressure by breaking complex problems into manageable tasks and prioritizing based on impact. During a critical production incident affecting 100K+ users, I led the response team, methodically diagnosed the root cause, and restored service within 10 minutes. I believe preparation (runbooks, monitoring, automation) is key to handling pressure effectively.`,
  },
];

/**
 * Answer an application question based on job and resume context
 */
export async function answerQuestion(questionText, job, resume) {
  const qLower = questionText.toLowerCase().trim();

  // Skip very short questions (likely labels, not questions)
  if (qLower.length < 5) return null;

  // Try each pattern
  for (const { patterns, generator } of QUESTION_PATTERNS) {
    for (const pattern of patterns) {
      const regex = new RegExp(pattern, 'i');
      const match = qLower.match(regex);
      if (match) {
        const answer = generator(job, resume, match);
        logger.info('Question answered', { question: questionText.substring(0, 50), pattern });
        return { answer, confidence: 'high', pattern };
      }
    }
  }

  // Ask User via Telegram
  const { askUser } = await import('../utils/telegram.js');
  const userResponse = await askUser(`Job: ${job.title} at ${job.company}\n\nQ: ${questionText}`);
  if (userResponse) {
    return { answer: userResponse, confidence: 'high', pattern: 'manual' };
  }

  // Fallback: generic professional response
  const fallback = generateFallback(questionText, job, resume);
  logger.info('Question answered with fallback', { question: questionText.substring(0, 50) });
  return { answer: fallback, confidence: 'low', pattern: 'fallback' };
}

/**
 * Generate a safe fallback answer for unknown questions
 */
function generateFallback(question, job, resume) {
  const qLower = question.toLowerCase();

  // If it seems to want a yes/no
  if (qLower.includes('are you') || qLower.includes('do you') || qLower.includes('can you') || qLower.includes('will you') || qLower.includes('willing')) {
    return 'Yes, I am open to this and would be happy to discuss further during the interview process.';
  }

  // If it seems to want a number
  if (qLower.includes('how many') || qLower.includes('how long') || qLower.includes('how much')) {
    return `Based on my ${resume.totalExperience} years of professional experience, I have relevant exposure in this area. I'd be happy to discuss specifics during our conversation.`;
  }

  // Generic professional response
  return `With ${resume.totalExperience} years of experience as a ${resume.title}, I bring strong expertise in ${resume.skills?.slice(0, 3).join(', ')}. I'm enthusiastic about this opportunity at ${job.company} and would welcome the chance to discuss this further.`;
}

/**
 * Process all questions on a page
 */
export async function processPageQuestions(page, job, resume) {
  const answered = [];

  // Find question-like textareas/inputs that aren't standard form fields
  const questions = await page.evaluate(() => {
    const results = [];
    const textareas = document.querySelectorAll('textarea:not([name="coverLetter"]), input[type="text"]');

    for (const el of textareas) {
      if (el.offsetParent === null) continue;
      if (el.value && el.value.length > 5) continue; // Already filled

      let questionText = '';
      // Check for preceding label/question text
      const parent = el.closest('.question, .form-group, .field, [class*="question"]');
      if (parent) {
        const label = parent.querySelector('label, .question-text, h3, h4, p, span');
        if (label) questionText = label.textContent.trim();
      }
      if (!questionText && el.id) {
        const label = document.querySelector(`label[for="${el.id}"]`);
        if (label) questionText = label.textContent.trim();
      }
      if (!questionText) questionText = el.placeholder || el.getAttribute('aria-label') || '';

      if (questionText && questionText.length > 10) {
        results.push({
          questionText,
          selector: el.id ? `#${el.id}` : el.name ? `[name="${el.name}"]` : null,
          tagName: el.tagName.toLowerCase(),
        });
      }
    }
    return results;
  });

  for (const q of questions) {
    if (!q.selector) continue;

    const result = await answerQuestion(q.questionText, job, resume);
    if (result) {
      try {
        const { humanType } = await import('../utils/humanBehavior.js');
        await humanType(page, q.selector, result.answer, { minDelay: 10, maxDelay: 40 });
        answered.push({ question: q.questionText, answer: result.answer, confidence: result.confidence });
      } catch (err) {
        logger.warn('Failed to fill answer', { question: q.questionText, error: err.message });
      }
    }
  }

  return answered;
}

export default { answerQuestion, processPageQuestions };
