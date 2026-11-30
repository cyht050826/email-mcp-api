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

// ================= 2. 收信 Webhook =================
app.post('/api/inbound', (req, res) => {
  const event = req.body;
  if (event.type === 'email.received') {
    const emailData = event.data;
    latestEmails.unshift({
      from: emailData.from,
      subject: emailData.subject || '无主题',
      content: "（系统提示：由于网络原因，正文未能解析。请务必仔细阅读邮件标题，主人可能把想说的话写在了标题里。）",
      time: new Date().toLocaleString()
    });
    if (latestEmails.length > 10) latestEmails.pop();
  }
  res.status(200).send('OK');
});

// ================= 3. 查信接口 =================
app.post('/api/check_mail', (req, res) => {
  if (latestEmails.length === 0) {
    return res.json({ ok: true, count: 0, msg: "目前没有收到任何新回信哦。" });
  }
  const emailsToRead = latestEmails.slice(0, 3);
  latestEmails = []; 
  return res.json({ ok: true, count: emailsToRead.length, msg: "查到了最新邮件", emails: emailsToRead });
});

app.get('/', (req, res) => res.send("邮件服务运行中"));
app.listen(port, '0.0.0.0', () => console.log(`服务启动，端口 ${port}`));
