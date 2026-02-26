# Azure TTS代理服务部署指南

## 概述
部署微软Azure TTS代理服务到Render.com，为威尔士语发音提供专业的神经网络语音合成。

## 前置要求
1. **Render.com账户**（免费计划即可）
2. **Azure TTS API密钥**（已确认有效）
3. **GitHub账户**（用于代码仓库）

## 部署步骤

### 步骤1：准备代码
部署包已准备在 `render-deploy/` 目录，包含：
- `server.js` - TTS代理服务器
- `package.json` - Node.js配置
- `render.yaml` - Render服务配置
- `test-server.js` - 测试脚本

### 步骤2：创建GitHub仓库
1. 在GitHub创建新仓库，如 `azure-tts-proxy`
2. 将 `render-deploy/` 目录内容推送到仓库：
   ```bash
   cd /Users/lin/.openclaw/workspace/render-deploy
   git init
   git add .
   git commit -m "Azure TTS代理服务"
   git branch -M main
   git remote add origin https://github.com/你的用户名/azure-tts-proxy.git
   git push -u origin main
   ```

### 步骤3：在Render创建服务
1. 登录 [Render.com](https://render.com)
2. 点击 "New +" → "Web Service"
3. 选择 "Build and deploy from a Git repository"
4. 连接GitHub账户，选择刚创建的仓库
5. Render会自动检测 `render.yaml` 配置

### 步骤4：设置环境变量
在Render服务设置中，添加以下环境变量：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `AZURE_TTS_API_KEY` | `5cf42bbb606d4c1da15d5f161af60a9e` | Azure TTS API密钥（必需） |
| `AZURE_TTS_REGION` | `eastus` | Azure服务区域 |
| `AZURE_TTS_DEFAULT_VOICE` | `cy-GB-NiaNeural` | 默认威尔士语语音 |
| `ALLOWED_ORIGINS` | `https://gosleep2018.github.io,http://localhost:8000` | 允许的来源 |

### 步骤5：部署
1. 点击 "Create Web Service"
2. Render会自动构建和部署
3. 部署完成后，获取服务URL（如 `https://azure-tts-proxy.onrender.com`）

### 步骤6：测试服务
1. 健康检查：`https://你的服务名.onrender.com/health`
2. 语音列表：`https://你的服务名.onrender.com/voices`
3. 威尔士语测试：`https://你的服务名.onrender.com/tts?text=Bore%20da`

## 网页更新

### 选项A：使用专用威尔士语页面
1. 文件：`web_pages/welsh_azure_tts.html`
2. 更新配置：将页面中的 `ttsProxyUrl` 替换为你的Render服务地址
3. 推送到GitHub Pages：
   ```bash
   cd web_pages
   bash push_tts_page.sh
   ```

### 选项B：更新现有页面
1. 修改 `web_pages/pronunciation_helper.html`
2. 替换Web Speech API调用为Azure TTS代理调用
3. 推送到GitHub Pages

## 验证

### 正确工作的标志
1. 威尔士语发音清晰自然（对比Web Speech API有明显提升）
2. 响应速度快（首次请求可能需要1-2秒）
3. 支持长文本合成

### 常见问题
1. **401错误**：Azure API密钥无效或过期
2. **404错误**：服务URL配置错误
3. **CORS错误**：`ALLOWED_ORIGINS`未包含你的域名
4. **语音不匹配**：检查 `voice` 参数是否为 `cy-GB-NiaNeural`

## 维护
1. **监控用量**：Azure TTS有免费额度，超出会收费
2. **更新密钥**：定期在Azure Portal轮换API密钥
3. **服务重启**：Render免费服务15分钟无请求会休眠，首次请求有冷启动延迟

## 安全建议
1. 不要在前端代码中暴露Azure API密钥
2. 使用环境变量存储敏感信息
3. 限制 `ALLOWED_ORIGINS` 到必要的域名
4. 定期更新API密钥

---
**部署完成后**，你的威尔士语发音将使用微软Azure神经网络TTS，发音质量显著提升。