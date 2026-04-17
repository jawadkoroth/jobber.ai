# JobPilot GCP Ubuntu Server Deployment Guide

Welcome to the headless deployment guide for JobPilot!

Because JobPilot uses headless Chromium to apply for jobs and handle platform logins, running it on a remote VM requires a specific workflow to handle CAPTCHAs, OTPs, and initial session creation. These steps guarantee long-term stability and eliminate the headache of headless browser detection bans.

## The Strategy: Local "Warming" -> Remote "Burning"

Job platforms like LinkedIn and Naukri have strict bot detection. If you attempt an initial login from a GCP datacenter IP on an account with zero cookies, you WILL hit an unsolvable CAPTCHA or be flagged.

Hence, we use a session portability workflow:
1.  **Local Waming (Your Local PC)**: You log in to your platforms locally. The browser is visible, you do the CAPTCHAs and OTPs manually from your normal home IP address.
2.  **Session Transfer**: You copy the generated SQLite `preferences.db` and the `.json` session files to your GCP Server.
3.  **Remote Burning (Your GCP Server)**: JobPilot runs *purely headless* on the server, injecting the battle-tested, pre-warmed cookies. Since it's doing regular actions with pre-approved sessions, the platforms leave it alone.

### Step 1: Initial Setup on GCP

1.  Provision an Ubuntu 22.04 LTS instance (e2-medium recommended, 4GB RAM minimum for Playwright stability).
2.  SSH into your instance.
3.  Copy `deploy/setup.sh` to the server and run it.
    ```bash
    chmod +x setup.sh
    ./setup.sh
    ```
4.  Copy the entire `jobpilot` codebase to `/opt/jobpilot/`.

### Step 2: "Warming" the Session Locally (Windows/Mac)

1.  Start your local JobPilot frontend and backend.
2.  Open the **Settings** page in the UI.
3.  Fill in your `Default` Company Settings, Preferences, and Telegram Information.
4.  Upload your PDF Resume here.
5.  Click the **"Test Login"** button for each platform (LinkedIn, Naukri, Indeed) that you want to enable.
6.  A *visible* browser window will open locally. **You have 3 minutes to manually type your credentials, solve any CAPTCHAs, and clear any OTPs.**
7.  Once logged in successfully, JobPilot creates JSON session files in `./server/sessions/`.

### Step 3: Pushing the Warmed Data

Transfer the *warmed* local files to your GCP instance:
1.  **Database**: Send `server/db/preferences.db` to `/opt/jobpilot/server/db/`
2.  **Sessions**: Send all `[platform]_session.json` inside the `server/sessions/` folder to `/opt/jobpilot/server/sessions/`
3.  **Resume**: Send your `resume.pdf` to `/opt/jobpilot/server/resume.pdf`

*Tip: You can use `scp` or a tool like FileZilla or WinSCP for this.*

### Step 4: Starting the Engine on GCP

Once the files are there, start PM2.

```bash
cd /opt/jobpilot/server/deploy
pm2 start ecosystem.config.cjs
pm2 save
```

This starts both the React Frontend Preview and the Express API Backend in Headless mode. Nginx will route port 80 traffic to both!

### Important: How CAPTCHAs work in Production

On GCP, the `HEADLESS` variable is set to true. The system cannot open a visible browser window.
Instead:
1.  If LinkedIn flags a check, or a Company signup demands an email verification, JobPilot **stops automatically**.
2.  It uses the `node-telegram-bot-api` to instantly message you. Example: `⚠️ CAPTCHA detected on company site. Stopping apply.`
3.  Also, on unknown job application questions. It will ping your Telegram saying: `Job: Devops Engineer at Google. Q: Do you have a work visa?` You just type back your answer in Telegram, and JobPilot instantly resumes executing and typing it into the form!

Now, you have a 24/7 cloud job search robot working for you.
