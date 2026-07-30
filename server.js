/* 问道长生 - 服务器
   npm start 启动，本地/云端通用
   API 密钥只存服务器，页面不暴露 */

var http=require('http'),https=require('https'),fs=require('fs'),path=require('path');

// ========== 配置（密钥设在环境变量 DEEPSEEK_KEY） ==========
var CFG={
  apiKey:process.env.DEEPSEEK_KEY||'',    // DeepSeek API 密钥（不写在代码里）
  port:process.env.PORT||8765
};
if(!CFG.apiKey)throw new Error('请设置环境变量 DEEPSEEK_KEY');
// ====================================

var DIR=__dirname;  // server.js 所在目录
var MIME={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',ico:'image/x-icon'};

http.createServer(function(req,res){
  if(req.method==='POST'&&req.url==='/api'){
    var body='';
    req.on('data',function(c){body+=c;});
    req.on('end',function(){
      var opts={
        hostname:'api.deepseek.com',
        path:'/chat/completions',
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          'Authorization':'Bearer '+CFG.apiKey,
          'Content-Length':Buffer.byteLength(body)
        }
      };
      var pr=https.request(opts,function(r){
        var rdata='';
        r.on('data',function(c){rdata+=c;});
        r.on('end',function(){
          res.writeHead(r.statusCode,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});
          res.end(rdata);
        });
      });
      pr.on('error',function(e){res.writeHead(502);res.end('API error: '+e.message);});
      pr.write(body);
      pr.end();
    });
    return;
  }
  // 静态文件
  var file=path.join(DIR,req.url==='/'?'xiuxian2.html':req.url.split('?')[0]);
  var ext=path.extname(file).slice(1);
  fs.readFile(file,function(e,d){
    if(e){res.writeHead(404);res.end('404');}
    else{res.writeHead(200,{'Content-Type':MIME[ext]||'text/plain'});res.end(d);}
  });
}).listen(CFG.port,'0.0.0.0',function(){
  /* 必须显式绑 0.0.0.0：只绑 localhost 的话，容器外的反向代理连不进来，
     Railway 那边就会一直返回 502 Application failed to respond */
  console.log('=================================');
  console.log('问道长生 已启动');
  console.log('监听地址 0.0.0.0:'+CFG.port);
  console.log('process.env.PORT = '+(process.env.PORT===undefined?'(未设置，回落到 8765)':process.env.PORT));
  console.log('=================================');
});

/* 别让一个异常把整个进程带走——否则 Railway 只会显示 502，看不出原因 */
process.on('uncaughtException',function(e){console.error('未捕获异常：',e&&e.message);});
process.on('unhandledRejection',function(e){console.error('未处理的 Promise 拒绝：',e&&e.message);});
