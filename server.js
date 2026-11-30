const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

let latestEmails = [];

// ================= 1. 发信接口 =================
app.post('/api/send_mail', async (req, res) => {
  const { sender_name, subject, content, to } = req.body;
  const targetEmail = to || process.env.TO_EMAIL;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: `${sender_name || 'AI Companion'} <onboarding@resend.dev>`,
        to: targetEmail,
        subject: subject || '来自 AI 的信',
        text: content,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Resend 请求失败');
    return res.json({ ok: true, msg: "发送成功" });
  } catch (err) {
    return res.status(500).json({ ok: false, msg: err.message });
  }
});

// ================= 2. 收信 Webhook（核心升级版） =================
app.post('/api/inbound', async (req, res) => {
  const event = req.body;
  
  // 先返回 200 给 Resend，防止它超时重试
  res.status(200).send('OK');

  if (event.type === 'email.received') {
    const emailData = event.data;
    const emailId = emailData.email_id || emailData.id; 
    
    let mailContent = "（解析正文失败）";

    try {
      // 🚀 核心魔法：拿着单号去 Resend 取完整信件
      console.log("正在通过 API 获取邮件详情:", emailId);
      const contentRes = await fetch(`https://api.resend.com/emails/${emailId}`, {
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`
        }
      });
      const contentData = await contentRes.json();
      
      // 如果取到了，就提取纯文本或 HTML
      mailContent = contentData.text || contentData.html || "（API 里也没有正文）";
      
      // 如果全是 HTML 标签，简单清洗一下
      if (mailContent === contentData.html) {
         mailContent = mailContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      }

    } catch (e) {
      console.log("获取正文失败:", e.message);
    }

    latestEmails.unshift({
      from: emailData.from,
      subject: emailData.subject || '无主题',
      content: mailContent,
      time: new Date().toLocaleString()
    });
    if (latestEmails.length > 10) latestEmails.pop();
    console.log("新邮件已存入信箱，解析后的内容:", mailContent);
  }
});

// ================= 3. 查信接口 =================
app.post('/api/check_mail', (req, res) => {
  if (latestEmails.length === 0) {
    return res.json({ ok: true, count: 0, msg: "目前没有收到任何新回信哦。" });
  }
  const emailsToRead = latestEmails.slice(0, 3);
  latestEmails = []; 

  return res.json({ 
    ok: true, 
    count: emailsToRead.length, 
    msg: "查到了最新邮件", 
    emails: emailsToRead 
  });
});

app.get('/', (req, res) => res.send("邮件服务运行中"));
app.listen(port, '0.0.0.0', () => console.log(`服务启动，端口 ${port}`));
