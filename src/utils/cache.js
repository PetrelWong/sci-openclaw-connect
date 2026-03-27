import { LRUCache } from 'lru-cache';
import config from '../config.js';

// 对话上下文缓存
const contextCache = new LRUCache({
  max: 500, // 最多缓存500个对话
  ttl: 1000 * 60 * 30, // 30分钟过期
});

/**
 * 获取对话上下文
 * @param {string} chatId - 会话ID
 * @returns {Array} 历史消息数组
 */
export function getContext(chatId) {
  return contextCache.get(chatId) || [];
}

/**
 * 添加消息到上下文
 * @param {string} chatId - 会话ID
 * @param {string} role - 角色 (user/assistant)
 * @param {string} content - 消息内容
 */
export function addToContext(chatId, role, content) {
  const context = getContext(chatId);
  
  context.push({ role, content });

  // 保持上下文轮数限制
  const maxMessages = config.openclaw.contextRounds * 2;
  while (context.length > maxMessages) {
    context.shift();
  }

  contextCache.set(chatId, context);
}

/**
 * 清除对话上下文
 * @param {string} chatId - 会话ID
 */
export function clearContext(chatId) {
  contextCache.delete(chatId);
}

/**
 * 获取缓存统计
 */
export function getCacheStats() {
  return {
    size: contextCache.size,
    max: contextCache.max,
  };
}

// 消息去重缓存（防止重复处理）
const messageIdCache = new LRUCache({
  max: 1000,
  ttl: 1000 * 60 * 5, // 5分钟
});

/**
 * 检查消息是否已处理
 * @param {string} messageId - 消息ID
 * @returns {boolean}
 */
export function isMessageProcessed(messageId) {
  if (messageIdCache.has(messageId)) {
    return true;
  }
  messageIdCache.set(messageId, true);
  return false;
}

export default {
  getContext,
  addToContext,
  clearContext,
  getCacheStats,
  isMessageProcessed,
};
