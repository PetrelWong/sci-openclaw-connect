import * as lark from '@larksuiteoapi/node-sdk';
import config from '../config.js';
import logger from '../utils/logger.js';

/**
 * 飞书 API 客户端
 */
class FeishuClient {
  constructor() {
    this.client = new lark.Client({
      appId: config.feishu.appId,
      appSecret: config.feishu.appSecret,
      disableTokenCache: false,
    });
  }

  /**
   * 发送文本消息
   * @param {string} receiveId - 接收者ID
   * @param {string} receiveIdType - ID类型 (open_id, user_id, chat_id)
   * @param {string} content - 消息内容
   */
  async sendMessage(receiveId, receiveIdType, content) {
    try {
      const response = await this.client.im.message.create({
        params: {
          receive_id_type: receiveIdType,
        },
        data: {
          receive_id: receiveId,
          msg_type: 'text',
          content: JSON.stringify({ text: content }),
        },
      });

      if (response.code !== 0) {
        throw new Error(`发送消息失败: ${response.msg}`);
      }

      logger.debug({ receiveId, receiveIdType }, '消息发送成功');
      return response.data;
    } catch (error) {
      logger.error({ error: error.message, receiveId }, '发送消息失败');
      throw error;
    }
  }

  /**
   * 回复消息
   * @param {string} messageId - 原消息ID
   * @param {string} content - 回复内容
   */
  async replyMessage(messageId, content) {
    try {
      const response = await this.client.im.message.reply({
        path: {
          message_id: messageId,
        },
        data: {
          msg_type: 'text',
          content: JSON.stringify({ text: content }),
        },
      });

      if (response.code !== 0) {
        throw new Error(`回复消息失败: ${response.msg}`);
      }

      logger.debug({ messageId }, '消息回复成功');
      return response.data;
    } catch (error) {
      logger.error({ error: error.message, messageId }, '回复消息失败');
      throw error;
    }
  }

  /**
   * 获取用户信息
   * @param {string} userId - 用户ID
   */
  async getUserInfo(userId) {
    try {
      const response = await this.client.contact.user.get({
        path: {
          user_id: userId,
        },
        params: {
          user_id_type: 'open_id',
        },
      });

      if (response.code !== 0) {
        throw new Error(`获取用户信息失败: ${response.msg}`);
      }

      return response.data.user;
    } catch (error) {
      logger.error({ error: error.message, userId }, '获取用户信息失败');
      return null;
    }
  }

  /**
   * 获取群信息
   * @param {string} chatId - 群ID
   */
  async getChatInfo(chatId) {
    try {
      const response = await this.client.im.chat.get({
        path: {
          chat_id: chatId,
        },
      });

      if (response.code !== 0) {
        throw new Error(`获取群信息失败: ${response.msg}`);
      }

      return response.data;
    } catch (error) {
      logger.error({ error: error.message, chatId }, '获取群信息失败');
      return null;
    }
  }

  /**
   * 获取机器人信息
   */
  async getBotInfo() {
    try {
      const response = await this.client.bot.botInfo();
      
      if (response.code !== 0) {
        throw new Error(`获取机器人信息失败: ${response.msg}`);
      }

      return response.data.bot;
    } catch (error) {
      logger.error({ error: error.message }, '获取机器人信息失败');
      return null;
    }
  }

  /**
   * 测试 API 连接
   */
  async testConnection() {
    const startTime = Date.now();
    
    try {
      const botInfo = await this.getBotInfo();
      
      return {
        success: true,
        latency: Date.now() - startTime,
        botName: botInfo?.app_name,
      };
    } catch (error) {
      return {
        success: false,
        latency: Date.now() - startTime,
        error: error.message,
      };
    }
  }
}

// 单例导出
export const feishuClient = new FeishuClient();
export default feishuClient;
