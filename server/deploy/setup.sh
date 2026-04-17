#!/bin/bash
# ═══════════════════════════════════════════════════════════════
# JobPilot — Ubuntu Server Setup Script for GCP
# Run this script on a fresh Ubuntu 22.04 LTS instance
# ═══════════════════════════════════════════════════════════════

set -e

echo "🚀 Starting JobPilot Server Setup..."

# Update system
sudo apt update && sudo apt upgrade -y

# Install prerequisites
sudo apt install -y curl wget git build-essential nginx sqlite3 zip unzip

# Install Node.js (v20 LTS recommended)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 globally
sudo npm install -g pm2

# Setup application directory
APP_DIR="/opt/jobpilot"
sudo mkdir -p $APP_DIR
sudo chown -R $USER:$USER $APP_DIR

echo "✅ System prerequisites installed."
echo "➡️  Next steps:"
echo "1. Copy your repository into $APP_DIR"
echo "2. Inside $APP_DIR/server run: npm install"
echo "3. Inside $APP_DIR/server run: npx playwright install --with-deps chromium"
echo "4. Copy your local SQLite database (server/data/preferences.db) and (server/sessions) to the VM."
echo "5. Start the engine: pm2 start server/deploy/ecosystem.config.cjs"
echo "6. Setup Nginx: sudo cp server/deploy/nginx.conf /etc/nginx/sites-available/jobpilot && sudo ln -s /etc/nginx/sites-available/jobpilot /etc/nginx/sites-enabled/ && sudo systemctl restart nginx"
