# API 文档

## 基础信息

- **Base URL**: `http://localhost:3000`

## 接口列表

### 健康检查

检查服务是否正常运行。

```
GET /health
```

**响应示例：**

```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600
}
```

---

### 飞书 Webhook

接收飞书消息事件的 Webhook 端点。

```
POST /webhook/feishu
```

此接口由飞书开放平台调用，无需手动请求。

---

### 获取消息日志

获取机器人处理的消息日志。

```
GET /api/logs
```

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| chatType | string | 过滤会话类型：`group` 或 `p2p` |
| status | string | 过滤状态：`success` 或 `error` |
| limit | number | 返回条数，默认 50 |
| offset | number | 偏移量，默认 0 |

**响应示例：**

```json
{
  "total": 100,
  "logs": [
    {
      "id": "abc123",
      "timestamp": "2024-01-01T12:00:00.000Z",
      "chatType": "group",
      "chatId": "oc_xxx",
      "chatName": "产品研发群",
      "userId": "ou_xxx",
      "userMessage": "帮我总结一下今天的会议",
      "botReply": "好的，以下是今天会议的要点...",
      "responseTime": 1500,
      "tokens": 486,
      "status": "success"
    }
  ]
}
```

---

### 获取统计信息

获取今日消息统计和系统状态。

```
GET /api/stats
```

**响应示例：**

```json
{
  "messages": {
    "totalMessages": 47,
    "successCount": 46,
    "errorCount": 1,
    "successRate": 98,
    "totalTokens": 12400,
    "avgResponseTime": 1200
  },
  "cache": {
    "size": 25,
    "max": 500
  },
  "uptime": 3600
}
```

---

### 测试连接

测试飞书 API 和 OpenClaw API 的连接状态。

```
GET /api/test
```

**响应示例：**

```json
{
  "feishu": {
    "success": true,
    "latency": 128,
    "botName": "OpenClaw助手"
  },
  "openclaw": {
    "success": true,
    "latency": 256,
    "response": "你好！有什么可以帮助你的吗？"
  },
  "overall": true
}
```

---

## 特殊命令

用户可以通过发送以下命令与机器人交互：

| 命令 | 说明 |
|------|------|
| `/clear` | 清除当前对话的上下文 |
| `清除上下文` | 同上 |
| `重新开始` | 同上 |
| `/help` | 显示帮助信息 |
| `帮助` | 同上 |

---

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误 |
| 500 | 服务器内部错误 |

## Webhook 配置

在飞书开放平台配置事件订阅时，需要：

1. **请求地址**：`https://your-domain.com/webhook/feishu`
2. **订阅事件**：`im.message.receive_v1`

首次配置时，飞书会发送 URL 验证请求，服务会自动处理并返回 challenge。
