import express from 'express';
import config, { validateConfig } from './config.js';
import logger, { getMessageLogs, getMessageStats } from './utils/logger.js';
import { getCacheStats } from './utils/cache.js';
import { messageHandler } from './feishu/message.js';
import { feishuClient } from './feishu/client.js';
import { openclawClient } from './openclaw/client.js';
import { 
  createEventDispatcher, 
  webhookMiddleware, 
  healthCheckHandler 
} from './feishu/webhook.js';

// 验证配置
try {
  validateConfig();
} catch (error) {
  logger.fatal({ error: error.message }, '配置验证失败');
  process.exit(1);
}

// 创建 Express 应用
const app = express();
app.use(express.json());

// 创建事件分发器
const dispatcher = createEventDispatcher();

// ==================== 路由 ====================

// 健康检查
app.get('/health', healthCheckHandler);

// 飞书 Webhook
app.post('/webhook/feishu', webhookMiddleware(dispatcher));

// 获取消息日志
app.get('/api/logs', (req, res) => {
  const { chatType, status, limit, offset } = req.query;
  const logs = getMessageLogs({
    chatType,
    status,
    limit: parseInt(limit) || 50,
    offset: parseInt(offset) || 0,
  });
  res.json(logs);
});

// 获取统计信息
app.get('/api/stats', (req, res) => {
  const messageStats = getMessageStats();
  const cacheStats = getCacheStats();
  res.json({
    messages: messageStats,
    cache: cacheStats,
    uptime: process.uptime(),
  });
});

// 测试连接
app.get('/api/test', async (req, res) => {
  logger.info('开始连接测试');

  const [feishuResult, openclawResult] = await Promise.all([
    feishuClient.testConnection(),
    openclawClient.testConnection(),
  ]);

  const result = {
    feishu: feishuResult,
    openclaw: openclawResult,
    overall: feishuResult.success && openclawResult.success,
  };

  logger.info({ result }, '连接测试完成');
  res.json(result);
});

// ==================== 启动服务 ====================

async function start() {
  // 初始化消息处理器
  await messageHandler.init();

  // 启动服务器
  const port = config.server.port;
  app.listen(port, () => {
    logger.info(`🚀 服务已启动: http://localhost:${port}`);
    logger.info(`📡 Webhook 地址: http://localhost:${port}/webhook/feishu`);
    logger.info(`❤️ 健康检查: http://localhost:${port}/health`);
    logger.info(`📊 统计信息: http://localhost:${port}/api/stats`);
    logger.info(`🧪 测试连接: http://localhost:${port}/api/test`);
  });

  // 启动时测试连接
  logger.info('正在测试 API 连接...');
  
  const feishuTest = await feishuClient.testConnection();
  if (feishuTest.success) {
    logger.info({ latency: feishuTest.latency }, '✅ 飞书 API 连接成功');
  } else {
    logger.warn({ error: feishuTest.error }, '⚠️ 飞书 API 连接失败');
  }

  const openclawTest = await openclawClient.testConnection();
  if (openclawTest.success) {
    logger.info({ latency: openclawTest.latency }, '✅ OpenClaw API 连接成功');
  } else {
    logger.warn({ error: openclawTest.error }, '⚠️ OpenClaw API 连接失败');
  }
}

// 优雅关闭
process.on('SIGTERM', () => {
  logger.info('收到 SIGTERM 信号，正在关闭服务...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('收到 SIGINT 信号，正在关闭服务...');
  process.exit(0);
});

// 启动
start().catch((error) => {
  logger.fatal({ error: error.message }, '服务启动失败');
  process.exit(1);
});
