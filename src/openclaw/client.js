import config from '../config.js';
import logger from '../utils/logger.js';

/**
 * OpenClaw API 客户端
 */
export class OpenClawClient {
  constructor() {
    this.baseUrl = config.openclaw.baseUrl;
    this.apiKey = config.openclaw.apiKey;
    this.model = config.openclaw.model;
    this.temperature = config.openclaw.temperature;
    this.maxTokens = config.openclaw.maxTokens;
  }

  /**
   * 发送聊天请求
   * @param {Array} messages - 消息数组
   * @param {Object} options - 可选参数
   * @returns {Promise<{content: string, tokens: number}>}
   */
  async chat(messages, options = {}) {
    const startTime = Date.now();

    const requestBody = {
      model: options.model || this.model,
      messages: [
        { role: 'system', content: config.systemPrompt },
        ...messages,
      ],
      temperature: options.temperature ?? this.temperature,
      max_tokens: options.maxTokens || this.maxTokens,
      stream: false,
    };

    logger.debug({ model: requestBody.model, messageCount: messages.length }, 'OpenClaw 请求');

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.timeout.request * 1000);

      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenClaw API 错误: ${response.status} - ${error}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';
      const tokens = data.usage?.total_tokens || 0;

      const responseTime = Date.now() - startTime;
      logger.debug({ responseTime, tokens }, 'OpenClaw 响应');

      return { content, tokens, responseTime };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('请求超时');
      }
      throw error;
    }
  }

  /**
   * 测试 API 连接
   * @returns {Promise<{success: boolean, latency: number}>}
   */
  async testConnection() {
    const startTime = Date.now();
    
    try {
      const { content } = await this.chat([
        { role: 'user', content: '你好' }
      ], { maxTokens: 50 });

      return {
        success: true,
        latency: Date.now() - startTime,
        response: content.slice(0, 100),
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
export const openclawClient = new OpenClawClient();
export default openclawClient;
