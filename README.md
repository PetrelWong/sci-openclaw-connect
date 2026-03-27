# 飞书接入 OpenClaw 智能助手

一个将 OpenClaw AI 接入飞书的开源项目，让你的飞书机器人拥有强大的 AI 对话能力。

## ✨ 功能特性

- 🤖 **智能对话**：基于 OpenClaw API 的智能问答
- 💬 **多场景支持**：支持群聊 @机器人、私聊自动回复、关键词触发
- 🧠 **上下文记忆**：支持多轮对话，保持上下文连贯
- ⚙️ **灵活配置**：可自定义系统提示词、模型参数等
- 📊 **日志监控**：完整的消息日志和统计分析

## 🚀 快速开始

### 1. 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

复制配置文件模板：

```bash
cp config/.env.example .env
```

编辑 `.env` 文件，填入你的配置：

```env
# 飞书应用配置
FEISHU_APP_ID=your_app_id
FEISHU_APP_SECRET=your_app_secret
FEISHU_VERIFICATION_TOKEN=your_verification_token
FEISHU_ENCRYPT_KEY=your_encrypt_key

# OpenClaw API 配置
OPENCLAW_API_KEY=your_openclaw_api_key
OPENCLAW_BASE_URL=https://api.openclaw.ai/v1
OPENCLAW_MODEL=openclaw-4-turbo

# 服务配置
PORT=3000
```

### 4. 启动服务

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

### 5. 配置飞书机器人

1. 登录 [飞书开放平台](https://open.feishu.cn/)
2. 创建企业自建应用
3. 添加「机器人」能力
4. 配置事件订阅，URL 填写：`https://your-domain.com/webhook/feishu`
5. 订阅以下事件：
   - `im.message.receive_v1` - 接收消息
6. 发布应用并添加到群组

## 📁 项目结构

```
feishu-openclaw-connect/
├── src/
│   ├── index.js           # 应用入口
│   ├── feishu/
│   │   ├── client.js      # 飞书 API 客户端
│   │   ├── webhook.js     # Webhook 处理
│   │   └── message.js     # 消息处理
│   ├── openclaw/
│   │   └── client.js      # OpenClaw API 客户端
│   ├── utils/
│   │   ├── logger.js      # 日志工具
│   │   └── cache.js       # 缓存工具
│   └── config.js          # 配置管理
├── config/
│   └── .env.example       # 环境变量模板
├── docs/
│   └── api.md             # API 文档
├── package.json
└── README.md
```

## ⚙️ 配置说明

### 触发方式

| 方式 | 说明 |
|------|------|
| @机器人 | 在群聊中 @机器人 触发回复 |
| 私聊 | 直接私聊机器人自动回复 |
| 关键词 | 消息包含指定关键词时触发 |

### 模型参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| model | openclaw-4-turbo | 使用的模型 |
| temperature | 0.7 | 创造性程度 (0-2) |
| max_tokens | 2048 | 最大输出长度 |
| context_rounds | 10 | 上下文轮数 |

## 📊 API 文档

详见 [docs/api.md](./docs/api.md)

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

## 📄 开源协议

MIT License
