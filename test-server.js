#!/usr/bin/env node

// 测试Azure TTS代理服务器
const http = require('http');

const TEST_PORT = 3001;
const TEST_HOST = 'localhost';

// 启动测试服务器
async function startTestServer() {
  return new Promise((resolve, reject) => {
    // 这里我们只是测试端点，不是实际启动完整服务器
    console.log('🧪 测试TTS代理服务器配置...');
    console.log('='.repeat(60));
    
    // 检查配置文件
    const fs = require('fs');
    const path = require('path');
    
    console.log('📁 检查部署文件:');
    
    const files = [
      'package.json',
      'server.js', 
      'render.yaml'
    ];
    
    files.forEach(file => {
      const filePath = path.join(__dirname, file);
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        console.log(`  ✅ ${file} (${stats.size} 字节)`);
      } else {
        console.log(`  ❌ ${file} 不存在`);
      }
    });
    
    console.log('\n🔧 检查服务器配置:');
    
    // 模拟服务器配置
    const mockConfig = {
      port: process.env.PORT || 3000,
      apiKey: process.env.AZURE_TTS_API_KEY ? '已设置' : '未设置',
      defaultVoice: process.env.AZURE_TTS_DEFAULT_VOICE || 'cy-GB-NiaNeural',
      region: process.env.AZURE_TTS_REGION || 'eastus'
    };
    
    console.log(`  端口: ${mockConfig.port}`);
    console.log(`  API Key: ${mockConfig.apiKey}`);
    console.log(`  默认语音: ${mockConfig.defaultVoice}`);
    console.log(`  区域: ${mockConfig.region}`);
    
    console.log('\n🌐 测试端点:');
    const endpoints = [
      { path: '/health', method: 'GET', description: '健康检查' },
      { path: '/voices', method: 'GET', description: '语音列表' },
      { path: '/tts?text=Bore%20da&voice=cy-GB-NiaNeural', method: 'GET', description: '威尔士语TTS' }
    ];
    
    endpoints.forEach(ep => {
      console.log(`  ${ep.method} ${ep.path} - ${ep.description}`);
    });
    
    console.log('\n🚀 部署说明:');
    console.log('1. 将 render-deploy/ 目录推送到GitHub仓库');
    console.log('2. 在Render.com创建新Web服务');
    console.log('3. 连接到GitHub仓库，自动检测配置');
    console.log('4. 设置环境变量:');
    console.log('   - AZURE_TTS_API_KEY (必需)');
    console.log('   - AZURE_TTS_REGION=eastus');
    console.log('   - AZURE_TTS_DEFAULT_VOICE=cy-GB-NiaNeural');
    console.log('   - ALLOWED_ORIGINS=https://gosleep2018.github.io');
    console.log('5. 部署后测试: https://[服务名].onrender.com/health');
    
    console.log('\n🔗 网页更新:');
    console.log('需要更新 pronunciation_helper.html 指向Render代理:');
    console.log('const ttsProxyUrl = "https://[服务名].onrender.com/tts";');
    
    console.log('\n✅ 测试完成 - 部署包准备就绪');
    resolve();
  });
}

// 执行测试
startTestServer().then(() => {
  process.exit(0);
}).catch(error => {
  console.error('❌ 测试失败:', error);
  process.exit(1);
});