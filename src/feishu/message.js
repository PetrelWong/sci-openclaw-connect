import config from '../config.js';
import logger, { logMessage } from '../utils/logger.js';
import { getContext, addToContext, clearContext, isMessageProcessed } from '../utils/cache.js';
import { openclawClient } from '../openclaw/client.js';
import { feishuClient } from './client.js';

/**
 * 消息处理器
 */
export class MessageHandler {
  constructor() {
    this.botOpenId = null;
  }

  /**
   * 初始化（获取机器人信息）
   */
  async init() {
    const botInfo = await feishuClient.getBotInfo();
    if (botInfo) {
      this.botOpenId = botInfo.open_id;
      logger.info({ botName: botInfo.app_name }, '机器人信息已加载');
    }
  }

  /**
   * 处理接收到的消息
   * @param {Object} event - 消息事件
   */
  async handleMessage(event) {
    const startTime = Date.now();
    const message = event.message;
    const sender = event.sender;

    // 消息去重
    if (isMessageProcessed(message.message_id)) {
      logger.debug({ messageId: message.message_id }, '重复消息，跳过处理');
      return;
    }

    // 获取消息内容
    const content = this.extractContent(message);
    if (!content) {
      logger.debug('无法提取消息内容');
      return;
    }

    // 判断是否需要响应
    const chatType = message.chat_type;
    const shouldRespond = this.shouldRespond(message, content);

    if (!shouldRespond) {
      logger.debug({ chatType, content: content.slice(0, 50) }, '不满足触发条件');
      return;
    }

    // 获取会话ID和用户信息
    const chatId = chatType === 'p2p' ? sender.sender_id.open_id : message.chat_id;
    const userId = sender.sender_id.open_id;

    logger.info({
      chatType,
      chatId,
      userId,
      content: content.slice(0, 100),
    }, '处理消息');

    try {
      // 检查特殊命令
      if (this.handleSpecialCommands(content, chatId, message)) {
        return;
      }

      // 获取上下文
      const context = getContext(chatId);
      
      // 添加用户消息到上下文
      addToContext(chatId, 'user', content);

      // 调用 OpenClaw
      const { content: reply, tokens, responseTime: openclawTime } = await openclawClient.chat([
        ...context,
        { role: 'user', content },
      ]);

      // 添加助手回复到上下文
      addToContext(chatId, 'assistant', reply);

      // 发送回复
      if (chatType === 'group') {
        await feishuClient.replyMessage(message.message_id, reply);
      } else {
        await feishuClient.sendMessage(userId, 'open_id', reply);
      }

      // 记录日志
      const totalTime = Date.now() - startTime;
      logMessage({
        chatType,
        chatId,
        chatName: chatType === 'group' ? message.chat_id : '私聊',
        userId,
        userMessage: content.slice(0, 200),
        botReply: reply.slice(0, 200),
        responseTime: totalTime,
        openclawTime,
        tokens,
        status: 'success',
      });

    } catch (error) {
      logger.error({ error: error.message, chatId }, '消息处理失败');

      // 发送错误提示
      const errorMsg = error.message.includes('超时')
        ? '抱歉，处理时间过长，请稍后重试或简化您的问题。'
        : '抱歉，处理消息时遇到问题，请稍后重试。';

      try {
        if (chatType === 'group') {
          await feishuClient.replyMessage(message.message_id, errorMsg);
        } else {
          await feishuClient.sendMessage(userId, 'open_id', errorMsg);
        }
      } catch (sendError) {
        logger.error({ error: sendError.message }, '发送错误消息失败');
      }

      // 记录错误日志
      logMessage({
        chatType,
        chatId,
        chatName: chatType === 'group' ? message.chat_id : '私聊',
        userId,
        userMessage: content.slice(0, 200),
        responseTime: Date.now() - startTime,
        status: 'error',
        error: error.message,
      });
    }
  }

  /**
   * 提取消息内容
   */
  extractContent(message) {
    if (message.message_type !== 'text') {
      return null;
    }

    try {
      const contentObj = JSON.parse(message.content);
      let text = contentObj.text || '';

      // 移除 @机器人 的提及
      text = text.replace(/@_user_\d+/g, '').trim();

      return text;
    } catch {
      return null;
    }
  }

  /**
   * 判断是否需要响应
   */
  shouldRespond(message, content) {
    const chatType = message.chat_type;

    // 私聊
    if (chatType === 'p2p') {
      return config.trigger.onPrivate;
    }

    // 群聊
    if (chatType === 'group') {
      // @机器人触发
      if (config.trigger.onMention) {
        const mentions = message.mentions || [];
        const isMentioned = mentions.some(m => m.id?.open_id === this.botOpenId);
        if (isMentioned) {
          return true;
        }
      }

      // 关键词触发
      if (config.trigger.keywords.length > 0) {
        const hasKeyword = config.trigger.keywords.some(keyword => 
          content.toLowerCase().includes(keyword.toLowerCase())
        );
        if (hasKeyword) {
          return true;
        }
      }

      return false;
    }

    return false;
  }

  /**
   * 处理特殊命令
   */
  handleSpecialCommands(content, chatId, message) {
    const lowerContent = content.toLowerCase().trim();

    // 清除上下文
    if (lowerContent === '/clear' || lowerContent === '清除上下文' || lowerContent === '重新开始') {
      clearContext(chatId);
      
      const reply = '已清除对话上下文，我们可以开始新的对话了！';
      
      if (message.chat_type === 'group') {
        feishuClient.replyMessage(message.message_id, reply);
      } else {
        feishuClient.sendMessage(chatId, 'open_id', reply);
      }

      logMessage({
        chatType: message.chat_type,
        chatId,
        userMessage: content,
        botReply: reply,
        responseTime: 0,
        tokens: 0,
        status: 'success',
      });

      return true;
    }

    // 帮助命令
    if (lowerContent === '/help' || lowerContent === '帮助') {
      const reply = `🤖 OpenClaw 助手使用指南

📝 基本使用
• 群聊中 @我 提问
• 私聊直接发送消息

⚙️ 特殊命令
• /clear 或 "清除上下文" - 重新开始对话
• /help 或 "帮助" - 显示此帮助

💡 提示
• 支持多轮对话，我会记住上下文
• 复杂问题请尽量描述清晰`;

      if (message.chat_type === 'group') {
        feishuClient.replyMessage(message.message_id, reply);
      } else {
        feishuClient.sendMessage(chatId, 'open_id', reply);
      }

      return true;
    }

    return false;
  }
}

// 单例导出
export const messageHandler = new MessageHandler();
export default messageHandler;
