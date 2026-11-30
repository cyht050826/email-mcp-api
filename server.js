const express = require('express');
const nodemailer = require('nodemailer');
const { ImapFlow } = require('imapflow');
const { simpleParser } = require('mailparser');

const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','POST,GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  if(req.method === 'OPTIONS') return res.status(200).end();
  next();
})
app.use(express.json());

app.use((err, req, res, next) => {
  console.error('全局捕获错误：',err);
  res.status(500).json({error: err.message});
});

app.post('/api/send_mail', async (req,res)=>{
  try{
    const {subject,content,sender_name} = req.body;
    if(!subject || !content) return res.status(400).json({error:"缺少subject或content"});
    const displayName = sender_name || "AI Companion";
    const transporter = nodemailer.createTransport({
      host:'smtp.qq.com',port:465,secure:true,
      auth:{user:process.env.QQ_EMAIL,pass:process.env.QQ_AUTH_CODE}
    })
    const info = await transporter.sendMail({
      from:`"${displayName}" <${process.env.QQ_EMAIL}>`,
      to: process.env.TO_EMAIL || process.env.QQ_EMAIL,
      subject, text:content
    })
    res.json({success:true,messageId:info.messageId})
  }catch(err){
    console.error('send_mail异常：',err);
    res.status(500).json({error:err.message})
  }
})

app.post('/api/check_mail',async (req,res)=>{
  try{
    const client = new ImapFlow({
      host:'imap.qq.com',port:993,secure:true,
      auth:{user:process.env.QQ_EMAIL,pass:process.env.QQ_AUTH_CODE},logger:false
    })
    await client.connect();
    let lock = await client.getMailboxLock("INBOX");
    let messages = [];
    try{
      let searchResult = await client.search({unseen:true});
      if(searchResult.length>0){
        let targetSeq = searchResult.slice(-3);
        let range = targetSeq.join(',');
        for await(let msg of client.fetch(range,{envelope:true,source:true})){
          let parsed = await simpleParser(msg.source);
          messages.push({
            subject: msg.envelope.subject||"无主题",
            from: msg.envelope.from?.[0]?.address||"未知发件人",
            date:msg.envelope.date,
            content:(parsed.text||"（无文字正文）").trim().slice(0,500)
          })
        }
        messages.reverse();
        await client.messageFlagsAdd(range,['\\Seen']);
      }
    }finally{lock.release()}
    await client.logout();
    if(messages.length===0){
      return res.json({success:true,count:0,emails:[],notice:"当前没有收到新的未读邮件（之前的邮件已阅读过，对方尚未回复）。"})
    }
    res.json({success:true,count:messages.length,emails:messages})
  }catch(err){
    console.error('check_mail异常：',err);
    res.status(500).json({error:err.message})
  }
})

app.listen(PORT, ()=>{
  console.log(`服务启动端口 ${PORT}`)
})
