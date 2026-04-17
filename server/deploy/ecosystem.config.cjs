module.exports = {
  apps: [
    {
      name: 'jobpilot-api',
      script: 'index.js',
      cwd: '/opt/jobpilot/server',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3001,
        HEADLESS: 'true', // Important for server environments
      },
    },
    {
      name: 'jobpilot-web',
      script: 'npm',
      args: 'run preview -- --port 3000 --host 0.0.0.0',
      cwd: '/opt/jobpilot/scratch',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    }
  ],
};
