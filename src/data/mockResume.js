// ═══════════════════════════════════════════════════════════════
// JobPilot — Mock Resume Profile
// ═══════════════════════════════════════════════════════════════

export const mockResume = {
  name: 'Jawad Koroth',
  title: 'DevOps Engineer',
  email: 'jawad.koroth@email.com',
  phone: '+91 9876543210',
  location: 'India',
  summary: 'Experienced DevOps Engineer with 4+ years of expertise in designing, building, and maintaining scalable cloud infrastructure. Proficient in containerization, CI/CD automation, infrastructure-as-code, and monitoring. Passionate about improving developer productivity and system reliability.',
  
  skills: [
    'Docker', 'Kubernetes', 'AWS', 'Terraform', 'Ansible',
    'Jenkins', 'GitLab CI', 'GitHub Actions', 'Linux', 'Python',
    'Bash', 'Prometheus', 'Grafana', 'ELK Stack', 'Nginx',
    'Redis', 'PostgreSQL', 'Git', 'CI/CD', 'Helm',
    'ArgoCD', 'Vault', 'CloudFormation', 'IaC',
  ],
  
  experience: [
    {
      company: 'TechCorp Solutions',
      role: 'DevOps Engineer',
      duration: 'Jan 2023 - Present',
      years: 2,
      highlights: [
        'Designed and maintained CI/CD pipelines using Jenkins and GitLab CI, reducing deployment time by 60%',
        'Managed Kubernetes clusters (EKS) serving 50+ microservices with 99.9% uptime',
        'Implemented Infrastructure as Code using Terraform for AWS resources across 3 environments',
        'Set up comprehensive monitoring with Prometheus, Grafana, and ELK Stack',
        'Automated security scanning in pipelines with Trivy and SonarQube',
      ]
    },
    {
      company: 'CloudBase Inc.',
      role: 'Junior DevOps Engineer',
      duration: 'Jun 2021 - Dec 2022',
      years: 1.5,
      highlights: [
        'Containerized 20+ legacy applications using Docker',
        'Configured and managed Nginx reverse proxy and load balancers',
        'Developed Ansible playbooks for server provisioning and configuration management',
        'Created automated backup and disaster recovery procedures',
        'Reduced infrastructure costs by 30% through right-sizing and spot instances',
      ]
    },
    {
      company: 'StartupXYZ',
      role: 'Linux System Administrator',
      duration: 'Jan 2020 - May 2021',
      years: 1.5,
      highlights: [
        'Managed 50+ Linux servers across staging and production environments',
        'Implemented centralized logging using ELK Stack',
        'Scripted routine maintenance tasks using Bash and Python',
        'Maintained 99.95% uptime SLA for production systems',
      ]
    }
  ],
  
  education: [
    {
      degree: 'B.Tech in Computer Science',
      university: 'National Institute of Technology',
      year: '2019',
      gpa: '8.2/10'
    }
  ],
  
  certifications: [
    { name: 'AWS Solutions Architect Associate', year: '2023' },
    { name: 'Certified Kubernetes Administrator (CKA)', year: '2022' },
    { name: 'HashiCorp Certified: Terraform Associate', year: '2023' },
  ],
  
  totalExperience: 5,
  
  preferences: {
    targetRoles: ['DevOps Engineer', 'Senior DevOps Engineer', 'SRE Engineer', 'Cloud Engineer', 'Platform Engineer'],
    locations: ['Bangalore, India', 'Remote (India)', 'Remote (Global)', 'Hyderabad, India'],
    minSalary: 15,
    workType: ['Remote', 'Hybrid'],
    noticePeriod: '30 days',
  }
};

export default mockResume;
