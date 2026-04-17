// ═══════════════════════════════════════════════════════════════
// JobPilot — Winston Structured Logger
// ═══════════════════════════════════════════════════════════════

import winston from 'winston';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir = path.join(__dirname, '..', 'logs');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'jobpilot' },
  transports: [
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 3,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5,
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, platform, ...meta }) => {
          const pfx = platform ? `[${platform}] ` : '';
          const extra = Object.keys(meta).length > 2 ? ` ${JSON.stringify(meta)}` : '';
          return `${timestamp} ${level}: ${pfx}${message}${extra}`;
        })
      ),
    }),
  ],
});

export default logger;
