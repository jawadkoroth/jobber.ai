// ═══════════════════════════════════════════════════════════════
// JobPilot — Telegram Bot Integration
// ═══════════════════════════════════════════════════════════════

import TelegramBot from 'node-telegram-bot-api';
import logger from './logger.js';
import { getPref } from '../db/preferences.js';
import fs from 'fs';

let bot = null;
let pendingQuestions = new Map(); // questionId -> promise resolution elements

/**
 * Initialize Telegram Bot using token from preferences
 */
export function initTelegram() {
  const token = getPref('telegramToken');
  const enabled = getPref('telegramEnabled') === 'true';

  if (!enabled || !token) {
    if (bot) {
      bot.stopPolling();
      bot = null;
    }
    logger.info('Telegram notifications are disabled or undefined.');
    return false;
  }

  if (bot) return true; // Already initialized

  try {
    bot = new TelegramBot(token, { polling: true });
    logger.info('Telegram Bot initialized');

    // Handle replies for questions
    bot.on('message', (msg) => {
      const chatId = msg.chat.id.toString();
      const savedChatId = getPref('telegramChatId');
      
      // Simple security check (only accept messages from the configured chat)
      if (savedChatId && chatId !== savedChatId) {
        return;
      }

      const text = msg.text;
      
      // If there are pending questions, assume the reply is for the most recent one
      if (pendingQuestions.size > 0 && !text.startsWith('/')) {
        // Just resolve the first pending question for simplicity in this case
        const firstKey = pendingQuestions.keys().next().value;
        const pending = pendingQuestions.get(firstKey);
        if (pending) {
          pending.resolve(text);
          pendingQuestions.delete(firstKey);
          notify(`✅ Received answer: "${text}"`);
        }
      }
    });

    bot.on('polling_error', (err) => {
      logger.error('Telegram polling error:', err);
    });

    return true;
  } catch (err) {
    logger.error('Failed to initialize Telegram bot:', err);
    bot = null;
    return false;
  }
}

/**
 * Send a simple text notification
 */
export async function notify(message, options = {}) {
  try {
    initTelegram();
    if (!bot) return;

    const chatId = getPref('telegramChatId');
    if (!chatId) {
      logger.warn('Cannot send Telegram notification: Chat ID not set');
      return;
    }

    await bot.sendMessage(chatId, message, { parse_mode: 'Markdown', ...options });
    logger.info('Sent Telegram notification');
  } catch (err) {
    logger.error('Error sending Telegram notification:', err);
  }
}

/**
 * Send an image/screenshot with optional caption
 */
export async function sendScreenshot(filePath, caption = '') {
  try {
    initTelegram();
    if (!bot) return;

    const chatId = getPref('telegramChatId');
    if (!chatId || !fs.existsSync(filePath)) return;

    await bot.sendPhoto(chatId, filePath, { caption: caption, parse_mode: 'Markdown' });
    logger.info('Sent Telegram screenshot');
  } catch (err) {
    logger.error('Error sending Telegram screenshot:', err);
  }
}

/**
 * Ask user a question and wait for a reply
 */
export async function askUser(question, timeoutMs = 300000) { // 5 mins default timeout
  try {
    initTelegram();
    if (!bot) return null;

    const chatId = getPref('telegramChatId');
    if (!chatId) return null;

    const questionId = Date.now().toString();
    
    await bot.sendMessage(chatId, `❓ *Question explicitly requiring your input:*\n\n${question}\n\n_Reply to this message with your answer._`, { parse_mode: 'Markdown' });
    logger.info(`Asked user a question on Telegram (ID: ${questionId})`);

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        if (pendingQuestions.has(questionId)) {
          pendingQuestions.delete(questionId);
          notify(`⚠️ User did not answer question in time. Using fallback.`);
          resolve(null);
        }
      }, timeoutMs);

      pendingQuestions.set(questionId, {
        resolve: (answer) => {
          clearTimeout(timeout);
          resolve(answer);
        }
      });
    });
  } catch (err) {
    logger.error('Error asking user on Telegram:', err);
    return null;
  }
}

export default { initTelegram, notify, sendScreenshot, askUser };
