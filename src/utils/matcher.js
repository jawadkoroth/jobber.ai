// ═══════════════════════════════════════════════════════════════
// JobPilot — Resume-to-Job Matching Algorithm
// ═══════════════════════════════════════════════════════════════

/**
 * Calculate match score between a job and a resume
 * Returns a score 0-100 with breakdown
 */
export function calculateMatch(job, resume) {
  const weights = {
    skills: 0.40,        // 40% weight
    title: 0.20,         // 20% weight
    location: 0.15,      // 15% weight
    experience: 0.10,    // 10% weight
    salary: 0.10,        // 10% weight
    workType: 0.05,      // 5% weight
  };

  // Skill match (0-100)
  const resumeSkillsLower = resume.skills.map(s => s.toLowerCase());
  const jobSkillsLower = job.skills.map(s => s.toLowerCase());
  const matchedSkills = jobSkillsLower.filter(s => resumeSkillsLower.includes(s));
  const missingSkills = jobSkillsLower.filter(s => !resumeSkillsLower.includes(s));
  const skillScore = jobSkillsLower.length > 0
    ? (matchedSkills.length / jobSkillsLower.length) * 100
    : 50;

  // Title match (0-100)
  const targetTitlesLower = resume.preferences.targetRoles.map(r => r.toLowerCase());
  const jobTitleLower = job.title.toLowerCase();
  let titleScore = 30; // base
  if (targetTitlesLower.some(t => jobTitleLower.includes(t) || t.includes(jobTitleLower))) {
    titleScore = 100;
  } else if (targetTitlesLower.some(t => {
    const words = t.split(' ');
    return words.some(w => w.length > 3 && jobTitleLower.includes(w));
  })) {
    titleScore = 70;
  }

  // Location match (0-100)
  const prefLocLower = resume.preferences.locations.map(l => l.toLowerCase());
  const jobLocLower = job.location.toLowerCase();
  let locationScore = 40;
  if (prefLocLower.some(l => jobLocLower.includes(l) || l.includes(jobLocLower))) {
    locationScore = 100;
  } else if (jobLocLower.includes('remote')) {
    locationScore = 90;
  } else if (jobLocLower.includes('india')) {
    locationScore = 60;
  }

  // Experience match (0-100)
  const jobExpRange = job.experience.match(/(\d+)-(\d+)/);
  let experienceScore = 50;
  if (jobExpRange) {
    const minExp = parseInt(jobExpRange[1]);
    const maxExp = parseInt(jobExpRange[2]);
    if (resume.totalExperience >= minExp && resume.totalExperience <= maxExp) {
      experienceScore = 100;
    } else if (resume.totalExperience >= minExp - 1 && resume.totalExperience <= maxExp + 1) {
      experienceScore = 75;
    } else if (resume.totalExperience < minExp) {
      experienceScore = Math.max(20, 100 - (minExp - resume.totalExperience) * 20);
    } else {
      experienceScore = Math.max(40, 100 - (resume.totalExperience - maxExp) * 10);
    }
  }

  // Salary match (0-100)
  let salaryScore = 70; // neutral
  if (job.salary && resume.preferences.minSalary) {
    if (job.salary.max >= resume.preferences.minSalary) {
      salaryScore = 100;
    } else if (job.salary.max >= resume.preferences.minSalary * 0.8) {
      salaryScore = 60;
    } else {
      salaryScore = 30;
    }
  }

  // Work type match (0-100)
  const prefWorkTypes = resume.preferences.workType.map(w => w.toLowerCase());
  const jobWorkType = job.workType.toLowerCase();
  const workTypeScore = prefWorkTypes.includes(jobWorkType) ? 100 : 40;

  // Calculate weighted total
  const total = Math.round(
    skillScore * weights.skills +
    titleScore * weights.title +
    locationScore * weights.location +
    experienceScore * weights.experience +
    salaryScore * weights.salary +
    workTypeScore * weights.workType
  );

  return {
    total: Math.min(100, total),
    breakdown: {
      skills: Math.round(skillScore),
      title: Math.round(titleScore),
      location: Math.round(locationScore),
      experience: Math.round(experienceScore),
      salary: Math.round(salaryScore),
      workType: Math.round(workTypeScore),
    },
    matchedSkills: matchedSkills.map(s => {
      const idx = jobSkillsLower.indexOf(s);
      return job.skills[idx];
    }),
    missingSkills: missingSkills.map(s => {
      const idx = jobSkillsLower.indexOf(s);
      return job.skills[idx];
    }),
  };
}

/**
 * Get match color based on score
 */
export function getMatchColor(score) {
  if (score >= 90) return { color: '#A29BFE', bg: 'rgba(108, 92, 231, 0.15)', label: 'Perfect Match' };
  if (score >= 75) return { color: '#55EFC4', bg: 'rgba(0, 206, 201, 0.12)', label: 'Strong Match' };
  if (score >= 60) return { color: '#00B894', bg: 'rgba(0, 184, 148, 0.12)', label: 'Good Match' };
  if (score >= 40) return { color: '#FDCB6E', bg: 'rgba(253, 203, 110, 0.12)', label: 'Moderate' };
  return { color: '#FF6B6B', bg: 'rgba(255, 107, 107, 0.1)', label: 'Low Match' };
}

export default calculateMatch;
