import * as lark from '@larksuiteoapi/node-sdk';
import config from '../config.js';
import logger from '../utils/logger.js';
import { messageHandler } from './message.js';

/**
 * 创建飞书事件分发器
 */
export function createEventDispatcher() {
  const dispatcher = new lark.EventDispatcher({
    verificationToken: config.feishu.verificationToken,
    encryptKey: config.feishu.encryptKey,
  });

  // 注册消息接收事件
  dispatcher.register({
    'im.message.receive_v1': async (data) => {
      logger.debug({ eventType: 'im.message.receive_v1' }, '收到消息事件');
      
      try {
        await messageHandler.handleMessage(data);
      } catch (error) {
        logger.error({ error: error.message }, '处理消息事件失败');
      }
    },
  });

  return dispatcher;
}

/**
 * 创建 Express 中间件处理 Webhook
 */
export function webhookMiddleware(dispatcher) {
  return async (req, res) => {
    const body = req.body;

    // 处理 URL 验证（飞书开放平台首次配置时的验证请求）
    if (body.type === 'url_verification') {
      logger.info('收到 URL 验证请求');
      return res.json({ challenge: body.challenge });
    }

    // 处理事件回调
    if (body.header) {
      const eventType = body.header.event_type;
      logger.debug({ eventType, eventId: body.header.event_id }, '收到事件回调');

      try {
        // 使用 SDK 的事件处理
        const result = await dispatcher.invoke(body);
        
        if (result) {
          return res.json(result);
        }
      } catch (error) {
        logger.error({ error: error.message, eventType }, '事件处理失败');
      }
    }

    // 默认返回成功
    res.json({ code: 0 });
  };
}

/**
 * 创建健康检查路由
 */
export function healthCheckHandler(req, res) {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
}

export default {
  createEventDispatcher,
  webhookMiddleware,
  healthCheckHandler,
};
