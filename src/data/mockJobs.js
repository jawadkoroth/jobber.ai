// ═══════════════════════════════════════════════════════════════
// JobPilot — Mock Job Listings (50+ DevOps/Cloud/SRE roles)
// ═══════════════════════════════════════════════════════════════

const companies = [
  { name: 'Razorpay', color: '#0066FF', industry: 'FinTech' },
  { name: 'Flipkart', color: '#F7D716', industry: 'E-Commerce' },
  { name: 'Zerodha', color: '#387ED1', industry: 'FinTech' },
  { name: 'PhonePe', color: '#5F259F', industry: 'FinTech' },
  { name: 'Swiggy', color: '#FC8019', industry: 'FoodTech' },
  { name: 'Meesho', color: '#570A57', industry: 'E-Commerce' },
  { name: 'CRED', color: '#1A1A2E', industry: 'FinTech' },
  { name: 'Infosys', color: '#007CC3', industry: 'IT Services' },
  { name: 'Wipro', color: '#3B1D8E', industry: 'IT Services' },
  { name: 'TCS', color: '#0072C6', industry: 'IT Services' },
  { name: 'HCL Tech', color: '#004C97', industry: 'IT Services' },
  { name: 'Google', color: '#4285F4', industry: 'Big Tech' },
  { name: 'Amazon', color: '#FF9900', industry: 'Big Tech' },
  { name: 'Microsoft', color: '#00A4EF', industry: 'Big Tech' },
  { name: 'Atlassian', color: '#0052CC', industry: 'SaaS' },
  { name: 'HashiCorp', color: '#000000', industry: 'DevTools' },
  { name: 'Postman', color: '#FF6C37', industry: 'DevTools' },
  { name: 'Freshworks', color: '#1DBF73', industry: 'SaaS' },
  { name: 'Ola', color: '#1BA94C', industry: 'Mobility' },
  { name: 'Dream11', color: '#E42B2B', industry: 'Gaming' },
  { name: 'Paytm', color: '#00BAF2', industry: 'FinTech' },
  { name: 'Zomato', color: '#CB202D', industry: 'FoodTech' },
  { name: 'Byju\'s', color: '#7B2D8E', industry: 'EdTech' },
  { name: 'Groww', color: '#5367FF', industry: 'FinTech' },
  { name: 'Slice', color: '#8B5CF6', industry: 'FinTech' },
  { name: 'Haptik', color: '#FFB800', industry: 'AI/ML' },
  { name: 'Red Hat', color: '#EE0000', industry: 'Open Source' },
  { name: 'MongoDB', color: '#00684A', industry: 'Database' },
  { name: 'Datadog', color: '#632CA6', industry: 'Observability' },
  { name: 'Grafana Labs', color: '#F46800', industry: 'Observability' },
];

const platforms = ['LinkedIn', 'Naukri', 'Indeed', 'Hirist'];
const locations = [
  'Bangalore, India', 'Mumbai, India', 'Hyderabad, India', 'Pune, India',
  'Gurgaon, India', 'Noida, India', 'Chennai, India', 'Remote (India)',
  'Remote (Global)', 'Bangalore / Remote'
];
const workTypes = ['Remote', 'Hybrid', 'Onsite'];
const experienceLevels = ['1-3 years', '2-4 years', '3-5 years', '4-7 years', '5-8 years', '6-10 years', '8-12 years'];

const allSkills = [
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Terraform', 'Ansible',
  'Jenkins', 'GitLab CI', 'GitHub Actions', 'ArgoCD', 'Helm', 'Linux',
  'Python', 'Bash', 'Go', 'Prometheus', 'Grafana', 'ELK Stack',
  'Datadog', 'Nginx', 'HAProxy', 'Redis', 'PostgreSQL', 'MongoDB',
  'RabbitMQ', 'Kafka', 'Vault', 'Consul', 'Packer', 'CloudFormation',
  'CI/CD', 'IaC', 'Microservices', 'Service Mesh', 'Istio',
  'Network Security', 'SIEM', 'SonarQube', 'Trivy', 'Git',
];

const titles = [
  'DevOps Engineer', 'Senior DevOps Engineer', 'Staff DevOps Engineer',
  'Cloud Engineer', 'Senior Cloud Engineer', 'Cloud Infrastructure Engineer',
  'SRE Engineer', 'Senior SRE', 'Site Reliability Engineer',
  'Platform Engineer', 'Senior Platform Engineer',
  'DevSecOps Engineer', 'Infrastructure Engineer',
  'Cloud Architect', 'DevOps Lead', 'Release Engineer',
  'Build & Release Engineer', 'Automation Engineer',
];

const descriptions = [
  'We are looking for an experienced professional to design, implement, and manage our cloud infrastructure. You will work closely with development teams to build and maintain CI/CD pipelines, ensure system reliability, and drive automation initiatives.',
  'Join our team to help scale our infrastructure to support millions of users. You will be responsible for container orchestration, monitoring, incident response, and building self-healing systems.',
  'We need a talented engineer to help us migrate our monolithic architecture to microservices on Kubernetes. You will own the entire infrastructure lifecycle from provisioning to decommissioning.',
  'Be part of our growing platform team that builds and maintains the internal developer platform. You will create tools and frameworks that enable developers to ship code faster and more reliably.',
  'Help us build a world-class observability stack. You will design and implement monitoring, alerting, and logging solutions that give our engineering teams deep insights into system behavior.',
  'We are seeking a security-minded engineer to integrate security practices into our CI/CD pipeline. You will work on vulnerability scanning, compliance automation, and secrets management.',
  'Work on cutting-edge cloud-native technologies to build a resilient and scalable infrastructure. You will be responsible for capacity planning, cost optimization, and disaster recovery.',
  'Join our SRE team to define and maintain SLOs/SLIs, conduct post-incident reviews, and drive reliability improvements across the organization.',
];

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomSkills(min = 4, max = 8) {
  const count = min + Math.floor(Math.random() * (max - min + 1));
  const shuffled = [...allSkills].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function randomSalary() {
  const min = [8, 10, 12, 15, 18, 20, 25, 30][Math.floor(Math.random() * 8)];
  const max = min + [5, 8, 10, 12, 15][Math.floor(Math.random() * 5)];
  return { min, max, currency: '₹', unit: 'LPA' };
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function generateJobs(count = 55) {
  const jobs = [];
  for (let i = 0; i < count; i++) {
    const company = randomPick(companies);
    const daysPosted = Math.floor(Math.random() * 7); // 0-6 days ago
    const salary = randomSalary();
    jobs.push({
      id: `job-${i + 1}`,
      title: randomPick(titles),
      company: company.name,
      companyColor: company.color,
      industry: company.industry,
      location: randomPick(locations),
      workType: randomPick(workTypes),
      experience: randomPick(experienceLevels),
      salary,
      salaryDisplay: `${salary.currency}${salary.min}-${salary.max} ${salary.unit}`,
      skills: randomSkills(),
      description: randomPick(descriptions),
      platform: randomPick(platforms),
      postedAt: daysAgo(daysPosted),
      daysAgo: daysPosted,
      applicants: Math.floor(Math.random() * 200) + 5,
      isEasyApply: Math.random() > 0.4,
      url: '#',
      saved: false,
      dismissed: false,
      applied: false,
    });
  }
  // Sort by newest first
  return jobs.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
}

export const mockJobs = generateJobs(55);

export const platformStats = {
  LinkedIn: mockJobs.filter(j => j.platform === 'LinkedIn').length,
  Naukri: mockJobs.filter(j => j.platform === 'Naukri').length,
  Indeed: mockJobs.filter(j => j.platform === 'Indeed').length,
  Hirist: mockJobs.filter(j => j.platform === 'Hirist').length,
};

export { allSkills, companies, platforms, locations };
