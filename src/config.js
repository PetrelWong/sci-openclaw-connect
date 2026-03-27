import 'dotenv/config';

export const config = {
  // 飞书配置
  feishu: {
    appId: process.env.FEISHU_APP_ID,
    appSecret: process.env.FEISHU_APP_SECRET,
    verificationToken: process.env.FEISHU_VERIFICATION_TOKEN,
    encryptKey: process.env.FEISHU_ENCRYPT_KEY,
  },

  // OpenClaw 配置
  openclaw: {
    apiKey: process.env.OPENCLAW_API_KEY,
    baseUrl: process.env.OPENCLAW_BASE_URL || 'https://api.openclaw.ai/v1',
    model: process.env.OPENCLAW_MODEL || 'openclaw-4-turbo',
    temperature: parseFloat(process.env.OPENCLAW_TEMPERATURE) || 0.7,
    maxTokens: parseInt(process.env.OPENCLAW_MAX_TOKENS) || 2048,
    contextRounds: parseInt(process.env.OPENCLAW_CONTEXT_ROUNDS) || 10,
  },

  // 系统提示词
  systemPrompt: process.env.SYSTEM_PROMPT || '你是一个友好的飞书助手，帮助团队解答问题、整理信息、提供建议。请用简洁专业的语言回复。',

  // 触发配置
  trigger: {
    onMention: process.env.TRIGGER_ON_MENTION !== 'false',
    onPrivate: process.env.TRIGGER_ON_PRIVATE !== 'false',
    keywords: process.env.TRIGGER_KEYWORDS?.split(',').filter(Boolean) || [],
  },

  // 服务配置
  server: {
    port: parseInt(process.env.PORT) || 3000,
    logLevel: process.env.LOG_LEVEL || 'info',
  },

  // 超时配置
  timeout: {
    request: parseInt(process.env.REQUEST_TIMEOUT) || 30,
  },
};

// 验证必要配置
export function validateConfig() {
  const required = [
    ['FEISHU_APP_ID', config.feishu.appId],
    ['FEISHU_APP_SECRET', config.feishu.appSecret],
    ['OPENCLAW_API_KEY', config.openclaw.apiKey],
  ];

  const missing = required.filter(([, value]) => !value).map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(`缺少必要的环境变量: ${missing.join(', ')}`);
  }
}

export default config;
