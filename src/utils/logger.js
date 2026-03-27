import pino from 'pino';
import config from '../config.js';

export const logger = pino({
  level: config.server.logLevel,
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  },
});

// 消息日志记录
const messageLogs = [];
const MAX_LOGS = 1000;

export function logMessage(data) {
  const logEntry = {
    id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
    timestamp: new Date().toISOString(),
    ...data,
  };

  messageLogs.unshift(logEntry);
  
  // 保持日志数量限制
  if (messageLogs.length > MAX_LOGS) {
    messageLogs.pop();
  }

  logger.info({
    type: 'message',
    chatType: data.chatType,
    userId: data.userId,
    responseTime: data.responseTime,
    tokens: data.tokens,
    status: data.status,
  }, `消息处理: ${data.status}`);

  return logEntry;
}

export function getMessageLogs(options = {}) {
  let logs = [...messageLogs];

  // 过滤
  if (options.chatType) {
    logs = logs.filter(log => log.chatType === options.chatType);
  }
  if (options.status) {
    logs = logs.filter(log => log.status === options.status);
  }

  // 分页
  const limit = options.limit || 50;
  const offset = options.offset || 0;
  
  return {
    total: logs.length,
    logs: logs.slice(offset, offset + limit),
  };
}

export function getMessageStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayLogs = messageLogs.filter(
    log => new Date(log.timestamp) >= today
  );

  const successLogs = todayLogs.filter(log => log.status === 'success');
  const totalTokens = successLogs.reduce((sum, log) => sum + (log.tokens || 0), 0);
  const totalResponseTime = successLogs.reduce((sum, log) => sum + (log.responseTime || 0), 0);

  return {
    totalMessages: todayLogs.length,
    successCount: successLogs.length,
    errorCount: todayLogs.length - successLogs.length,
    successRate: todayLogs.length > 0 
      ? Math.round((successLogs.length / todayLogs.length) * 100) 
      : 100,
    totalTokens,
    avgResponseTime: successLogs.length > 0 
      ? Math.round(totalResponseTime / successLogs.length) 
      : 0,
  };
}

export default logger;
