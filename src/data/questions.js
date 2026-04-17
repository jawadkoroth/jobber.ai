// ═══════════════════════════════════════════════════════════════
// JobPilot — Common Application Questions & AI Answers
// ═══════════════════════════════════════════════════════════════

export const commonQuestions = [
  {
    id: 'q1',
    question: 'Why are you interested in this role?',
    category: 'Motivation',
    answer: `I'm drawn to this position because it aligns perfectly with my passion for building scalable, reliable infrastructure. Over the past 4+ years, I've developed deep expertise in container orchestration, CI/CD automation, and cloud architecture. I'm excited about the opportunity to bring this experience to your team while tackling the unique infrastructure challenges at scale. Your company's commitment to engineering excellence and innovation particularly resonates with my professional values.`
  },
  {
    id: 'q2',
    question: 'Describe your experience with CI/CD pipelines.',
    category: 'Technical',
    answer: `I have extensive experience designing and maintaining CI/CD pipelines using Jenkins, GitLab CI, and GitHub Actions. At my current role, I architected a multi-stage pipeline that handles automated testing, security scanning (Trivy, SonarQube), container building, and deployment to Kubernetes clusters. This reduced our deployment time from 2 hours to 15 minutes and enabled the team to ship 5x more frequently. I've also implemented GitOps workflows using ArgoCD for declarative, version-controlled deployments.`
  },
  {
    id: 'q3',
    question: 'How do you handle production incidents?',
    category: 'Behavioral',
    answer: `I follow a structured incident response methodology: 1) Detect and alert — using Prometheus/Grafana dashboards and PagerDuty for on-call rotation, 2) Triage — quickly assess severity and impact, communicate with stakeholders, 3) Mitigate — apply immediate fixes (rollback, scaling, failover) to restore service, 4) Root cause analysis — conduct thorough post-incident reviews with blameless retrospectives, 5) Prevention — implement systemic improvements to prevent recurrence. I've successfully managed P1 incidents affecting 100K+ users and improved our MTTR from 45 minutes to under 10 minutes.`
  },
  {
    id: 'q4',
    question: 'What is your experience with Kubernetes?',
    category: 'Technical',
    answer: `I'm a CKA-certified Kubernetes administrator with hands-on experience managing production EKS clusters serving 50+ microservices. My expertise includes: cluster setup and upgrades, Helm chart development, RBAC and network policies, HPA/VPA for autoscaling, service mesh (Istio), and GitOps deployments with ArgoCD. I've also implemented cluster monitoring with Prometheus Operator and designed multi-environment (dev/staging/prod) cluster strategies. I'm comfortable troubleshooting complex issues like pod scheduling, resource contention, and networking problems.`
  },
  {
    id: 'q5',
    question: 'Tell us about a challenging project you led.',
    category: 'Behavioral',
    answer: `I led the migration of our monolithic application to a microservices architecture on Kubernetes. The challenge was doing this with zero downtime for a system serving 2M+ daily active users. I designed a strangler fig migration pattern, set up a service mesh for inter-service communication, and implemented a blue-green deployment strategy. The project took 6 months and involved coordinating with 4 development teams. The result: 99.99% uptime during migration, 40% reduction in infrastructure costs, and 3x improvement in deployment frequency.`
  },
  {
    id: 'q6',
    question: 'How do you approach Infrastructure as Code?',
    category: 'Technical',
    answer: `I'm a strong advocate for IaC principles. I use Terraform as my primary IaC tool (HashiCorp certified) for provisioning cloud resources, with modules organized by service/team for reusability. My approach includes: version-controlled infrastructure with PR-based reviews, automated plan/apply via CI pipelines, state management with remote backends (S3 + DynamoDB), drift detection, and policy enforcement using Sentinel/OPA. I complement Terraform with Ansible for configuration management and Packer for golden image creation.`
  },
  {
    id: 'q7',
    question: 'What is your expected salary/CTC?',
    category: 'HR',
    answer: `Based on my 4+ years of experience as a DevOps Engineer, relevant certifications (CKA, AWS SA, Terraform Associate), and the current market standards for this role, I'm looking at a CTC in the range of ₹18-25 LPA. However, I'm flexible and open to discussion based on the overall compensation package, including benefits, learning opportunities, and growth potential within the organization.`
  },
  {
    id: 'q8',
    question: 'Why are you leaving your current company?',
    category: 'HR',
    answer: `I've had a great experience at my current company where I've grown significantly as a DevOps professional. I'm now looking for a role that offers greater scale challenges, exposure to cutting-edge technologies, and an opportunity to contribute to a larger impact. I believe your organization offers the right environment for my next career step, with its commitment to innovation and engineering culture.`
  },
  {
    id: 'q9',
    question: 'Describe your monitoring and observability experience.',
    category: 'Technical',
    answer: `I've built comprehensive observability stacks encompassing three pillars: Metrics (Prometheus + Grafana with custom dashboards and alerts), Logs (ELK Stack — Elasticsearch, Logstash, Kibana — with structured logging standards), and Traces (Jaeger for distributed tracing in microservices). I've defined SLIs/SLOs for critical services, implemented error budgets, and created runbooks for common alert scenarios. This observability framework reduced our MTTR by 70% and enabled proactive capacity planning.`
  },
  {
    id: 'q10',
    question: 'What is your notice period?',
    category: 'HR',
    answer: `My current notice period is 30 days. I can start discussions about the joining date once we align on the offer details. I'm committed to ensuring a smooth transition at my current organization while being punctual about joining the new role.`
  },
  {
    id: 'q11',
    question: 'How do you ensure security in DevOps workflows?',
    category: 'Technical',
    answer: `Security is integrated into every stage of my DevOps workflows (DevSecOps approach): 1) Code — SAST scanning with SonarQube, dependency vulnerability scanning, 2) Build — Container image scanning with Trivy, signed images, 3) Deploy — OPA/Gatekeeper for Kubernetes policy enforcement, secrets management with HashiCorp Vault, 4) Runtime — Network policies, RBAC, runtime security monitoring, 5) Compliance — Automated compliance checks and audit logging. This shift-left approach catches 80%+ of vulnerabilities before they reach production.`
  },
  {
    id: 'q12',
    question: 'Are you comfortable with on-call rotations?',
    category: 'HR',
    answer: `Yes, absolutely. I understand that on-call responsibilities are a crucial part of maintaining reliable systems. I have experience with structured on-call rotations using PagerDuty, and I've contributed to improving our on-call experience by: creating comprehensive runbooks, reducing alert noise through better threshold tuning, and implementing automated remediation for common issues. I believe good on-call practices, paired with reliable systems, make the experience manageable and valuable.`
  },
];

export const questionCategories = ['All', 'Technical', 'Behavioral', 'HR', 'Motivation'];

export const coverLetterTemplates = [
  {
    id: 'formal',
    name: 'Professional Formal',
    tone: 'Formal and polished',
  },
  {
    id: 'modern',
    name: 'Modern & Confident',
    tone: 'Confident yet approachable',
  },
  {
    id: 'startup',
    name: 'Startup Friendly',
    tone: 'Casual and enthusiastic',
  },
];

export function generateCoverLetter(job, resume, template = 'modern') {
  const matchedSkills = job.skills.filter(s => resume.skills.includes(s));
  
  const tones = {
    formal: {
      greeting: 'Dear Hiring Manager,',
      opening: `I am writing to express my keen interest in the ${job.title} position at ${job.company}. With ${resume.totalExperience} years of dedicated experience in DevOps engineering and cloud infrastructure, I am confident in my ability to make a significant contribution to your team.`,
      closing: 'I would welcome the opportunity to discuss how my skills and experience align with your team\'s goals. Thank you for considering my application.\n\nYours sincerely,',
    },
    modern: {
      greeting: `Hi ${job.company} Team,`,
      opening: `I'm excited to apply for the ${job.title} role at ${job.company}. As a DevOps engineer with ${resume.totalExperience} years of experience building and scaling cloud infrastructure, I've been following ${job.company}'s growth in the ${job.industry} space and would love to contribute to your engineering journey.`,
      closing: 'I\'d love the chance to chat about how I can contribute to your team. Looking forward to hearing from you!\n\nBest regards,',
    },
    startup: {
      greeting: `Hey ${job.company}! 👋`,
      opening: `I saw your ${job.title} opening and got genuinely excited — this feels like a perfect match. I've spent the last ${resume.totalExperience} years immersed in DevOps, from dockerizing legacy apps to orchestrating Kubernetes clusters at scale, and I'm looking for exactly this kind of challenge.`,
      closing: 'Would love to hop on a call and discuss further. Let\'s build something awesome together!\n\nCheers,',
    }
  };

  const tone = tones[template] || tones.modern;

  return `${tone.greeting}

${tone.opening}

Here's what I bring to the table:

• **Technical Match**: I have hands-on experience with ${matchedSkills.slice(0, 5).join(', ')}${matchedSkills.length > 5 ? ` and ${matchedSkills.length - 5} more relevant technologies` : ''} — directly aligned with your requirements.

• **Proven Impact**: At my current role, I designed CI/CD pipelines that reduced deployment time by 60%, managed Kubernetes clusters with 99.9% uptime, and implemented comprehensive IaC using Terraform across multiple environments.

• **Reliability Focus**: I've built observability stacks (Prometheus, Grafana, ELK) that cut incident response time by 70%, and I'm experienced with structured incident management and post-mortems.

• **Certifications**: I hold AWS Solutions Architect, CKA, and Terraform Associate certifications, demonstrating my commitment to continuous learning.

I'm particularly drawn to ${job.company}'s work in ${job.industry} and believe my experience with ${matchedSkills.slice(0, 3).join(', ')} would help accelerate your infrastructure goals.

${tone.closing}
${resume.name}`;
}

export default commonQuestions;
