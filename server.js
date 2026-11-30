const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

app.post('/api/send_mail', async (req, res) => {
  console.log("收到发信请求:", req.body);
  const { sender_name, subject, content, to } = req.body;
  const targetEmail = to || process.env.TO_EMAIL; // 兜底：MCP漏传就用默认邮箱

  if (!targetEmail) {
    return res.status(400).json({ ok: false, msg: "缺少收件邮箱 to" });
  }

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

    console.log("邮件发送成功:", data.id);
    return res.json({ ok: true, msg: "发送成功", messageId: data.id });
  } catch (err) {
    console.error("发送失败:", err.message);
    return res.status(500).json({ ok: false, msg: err.message });
  }
});

app.get('/', (req, res) => res.send("邮件服务运行中"));
app.listen(port, '0.0.0.0', () => console.log(`服务启动，端口 ${port}`));
