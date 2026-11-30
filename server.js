const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

// 用一个全局变量当“临时信箱”，保存最新收到的邮件
let latestEmails = [];

// ================= 1. 发信接口（不变） =================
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

// ================= 2. 收信 Webhook（只存信，不回信） =================
app.post('/api/inbound', (req, res) => {
  const event = req.body;
  if (event.type === 'email.received') {
    const emailData = event.data;
    // 把收到的信存入信箱
    latestEmails.unshift({
      from: emailData.from,
      subject: emailData.subject || '无主题',
      content: emailData.text || "（这封邮件没有纯文本内容）",
      time: new Date().toLocaleString()
    });
    // 最多存10封，防止内存爆掉
    if (latestEmails.length > 10) latestEmails.pop();
    console.log("信箱收到新邮件:", latestEmails[0]);
  }
  res.status(200).send('OK');
});

// ================= 3. 新增：给糯叽叽调用的“查信”接口 =================
app.post('/api/check_mail', (req, res) => {
  console.log("糯叽叽正在查收邮件...");
  if (latestEmails.length === 0) {
    return res.json({ ok: true, count: 0, msg: "目前没有收到任何新回信哦。" });
  }
  
  // 返回最新的3封信
  const emailsToRead = latestEmails.slice(0, 3);
  // 读取后清空信箱（避免重复读取）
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
