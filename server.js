#!/usr/bin/env node

/**
 * Azure TTS代理服务 - 专门用于威尔士语发音
 * 部署到Render.com
 */

const http = require('http');
const https = require('https');
const url = require('url');
const crypto = require('crypto');

// 配置 - 从环境变量读取
const CONFIG = {
  port: Number(process.env.PORT || 3000),
  apiKey: process.env.AZURE_TTS_API_KEY || '',
  region: process.env.AZURE_TTS_REGION || 'eastus',
  endpoint: '',
  defaultVoice: process.env.AZURE_TTS_DEFAULT_VOICE || 'cy-GB-NiaNeural',
  outputFormat: process.env.AZURE_TTS_OUTPUT_FORMAT || 'audio-24khz-96kbitrate-mono-mp3',
  allowedOrigins: (process.env.ALLOWED_ORIGINS || 'https://gosleep2018.github.io,http://localhost:8000').split(',').map(s => s.trim())
};

CONFIG.endpoint = `https://${CONFIG.region}.tts.speech.microsoft.com/cognitiveservices/v1`;

console.log('🎧 Azure TTS代理服务启动中...');
console.log('='.repeat(60));
console.log(`📡 端口: ${CONFIG.port}`);
console.log(`🗣️  默认语音: ${CONFIG.defaultVoice}`);
console.log(`🌐 允许的来源: ${CONFIG.allowedOrigins.join(', ')}`);
console.log(`⚡ 输出格式: ${CONFIG.outputFormat}`);

if (!CONFIG.apiKey) {
  console.error('❌ 错误: AZURE_TTS_API_KEY环境变量未设置');
  console.error('请在Render.com的环境变量中设置:');
  console.error('  AZURE_TTS_API_KEY=你的Azure TTS API密钥');
  console.error('  AZURE_TTS_REGION=eastus (或其他区域)');
  console.error('  AZURE_TTS_DEFAULT_VOICE=cy-GB-NiaNeural');
  process.exit(1);
}

console.log('✅ 配置检查通过');

// 生成缓存键
function getCacheKey(text, voice) {
  const hash = crypto.createHash('md5').update(`${text}:${voice}`).digest('hex');
  return `${hash}.mp3`;
}

// 检查缓存（简化版，Render上可能不需要持久缓存）
function getFromCache(text, voice) {
  // 在Render上，我们可以使用内存缓存或简单的文件缓存
  // 这里返回null，实际部署时可以考虑添加Redis或文件缓存
  return null;
}

// 保存到缓存（简化版）
function saveToCache(text, voice, audioData) {
  // 在Render上，缓存可能不持久，这里跳过
  console.log(`💾 音频已生成 (${audioData.length} 字节)`);
}

// 调用Azure TTS API
function callAzureTTS(text, voice = CONFIG.defaultVoice) {
  return new Promise((resolve, reject) => {
    console.log(`🔊 请求TTS: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}" (语音: ${voice})`);
    
    // 创建SSML - 专门为威尔士语优化
    const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="cy-GB">
      <voice name="${voice}">
        <prosody rate="medium" pitch="default">
          ${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}
        </prosody>
      </voice>
    </speak>`;
    
    const options = {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': CONFIG.apiKey,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': CONFIG.outputFormat,
        'User-Agent': 'OpenClaw-Welsh-TTS/1.0'
      }
    };
    
    const req = https.request(CONFIG.endpoint, options, (res) => {
      if (res.statusCode !== 200) {
        console.error(`❌ Azure TTS API错误: ${res.statusCode}`);
        reject(new Error(`Azure TTS API错误: ${res.statusCode}`));
        return;
      }
      
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const audioData = Buffer.concat(chunks);
        console.log(`✅ 音频合成成功: ${audioData.length} 字节`);
        saveToCache(text, voice, audioData);
        resolve(audioData);
      });
    });
    
    req.on('error', (err) => {
      console.error('❌ Azure TTS请求失败:', err.message);
      reject(err);
    });
    
    req.write(ssml);
    req.end();
  });
}

// HTTP服务器
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  
  // 日志请求
  console.log(`📥 ${new Date().toISOString()} ${req.method} ${parsedUrl.pathname}`);
  
  // CORS处理
  const origin = req.headers.origin || '';
  const allowAll = CONFIG.allowedOrigins.includes('*');
  const allowedOrigin = allowAll ? '*' : 
                       (origin && CONFIG.allowedOrigins.includes(origin)) ? origin : null;
  
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // 处理OPTIONS预检请求
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  // 健康检查端点
  if (parsedUrl.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      status: 'ok', 
      service: 'azure-tts-proxy',
      voice: CONFIG.defaultVoice,
      region: CONFIG.region,
      timestamp: new Date().toISOString()
    }));
    return;
  }
  
  // 语音列表端点
  if (parsedUrl.pathname === '/voices') {
    const welshVoices = [
      { name: 'cy-GB-NiaNeural', gender: 'Female', description: '威尔士语 - Nia (女声)' },
      { name: 'cy-GB-AledNeural', gender: 'Male', description: '威尔士语 - Aled (男声)' }
    ];
    
    const otherVoices = [
      { name: 'en-US-JennyNeural', gender: 'Female', description: '英语 - Jenny (女声)' },
      { name: 'en-US-GuyNeural', gender: 'Male', description: '英语 - Guy (男声)' },
      { name: 'zh-CN-XiaoxiaoNeural', gender: 'Female', description: '中文 - 晓晓 (女声)' }
    ];
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      default: CONFIG.defaultVoice,
      welsh: welshVoices,
      other: otherVoices
    }));
    return;
  }
  
  // TTS端点
  if (parsedUrl.pathname === '/tts' && (req.method === 'GET' || req.method === 'POST')) {
    let text, voice;
    
    if (req.method === 'GET') {
      text = parsedUrl.query.text;
      voice = parsedUrl.query.voice || CONFIG.defaultVoice;
    } else {
      // POST请求 - 解析JSON
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', async () => {
        try {
          const data = JSON.parse(body);
          text = data.text;
          voice = data.voice || CONFIG.defaultVoice;
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: '无效的JSON请求体' }));
          return;
        }
        
        await handleTTSRequest(text, voice, res);
      });
      return;
    }
    
    // GET请求处理
    await handleTTSRequest(text, voice, res);
    return;
  }
  
  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: '未找到端点', path: parsedUrl.pathname }));
});

// 处理TTS请求
async function handleTTSRequest(text, voice, res) {
  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: '缺少text参数' }));
    return;
  }
  
  try {
    // 检查缓存
    const cachedAudio = getFromCache(text, voice);
    if (cachedAudio) {
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': cachedAudio.length,
        'X-TTS-Cache': 'hit',
        'X-TTS-Voice': voice
      });
      res.end(cachedAudio);
      return;
    }
    
    // 调用Azure API
    const audioData = await callAzureTTS(text, voice);
    
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Content-Length': audioData.length,
      'X-TTS-Cache': 'miss',
      'X-TTS-Voice': voice
    });
    res.end(audioData);
    
  } catch (error) {
    console.error('❌ TTS处理失败:', error.message);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      error: 'TTS合成失败', 
      details: error.message,
      voice: voice 
    }));
  }
}

// 启动服务器
server.listen(CONFIG.port, () => {
  console.log('='.repeat(60));
  console.log(`🚀 Azure TTS代理服务已启动`);
  console.log(`📍 本地地址: http://localhost:${CONFIG.port}`);
  console.log(`🔊 测试TTS: http://localhost:${CONFIG.port}/tts?text=Bore%20da`);
  console.log(`❤️  健康检查: http://localhost:${CONFIG.port}/health`);
  console.log(`🗣️  语音列表: http://localhost:${CONFIG.port}/voices`);
  console.log('='.repeat(60));
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n🛑 正在关闭TTS代理服务...');
  server.close(() => {
    console.log('✅ 服务已关闭');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 收到SIGTERM信号，正在关闭...');
  server.close(() => {
    console.log('✅ 服务已关闭');
    process.exit(0);
  });
});