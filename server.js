const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

// ================= 1. 发信接口 =================
app.post('/api/send_mail', async (req, res) => {
  console.log("收到发信请求:", req.body);
  const { sender_name, subject, content, to } = req.body;
  const targetEmail = to || process.env.TO_EMAIL; // 兜底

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

// ================= 2. 收信 Webhook 接口 =================
app.post('/api/inbound', (req, res) => {
  const event = req.body;
  
  // 打印一下收到的完整数据，方便在 Render 日志里查看
  console.log("【收到 Webhook 推送】", JSON.stringify(event, null, 2));

  // 判断是否是收到邮件的事件
  if (event.type === 'email.received') {
    const emailData = event.data;
    console.log("=====================");
    console.log("收到回信啦！");
    console.log("发件人:", emailData.from);
    console.log("主题:", emailData.subject);
    console.log("内容:", emailData.text);
    console.log("=====================");
  }

 // 直接把我们收到的数据，当作结果塞回去！
  res.status(200).json({ 收到啦: true, 内容: req.body });

// ================= 3. 根路径健康检查 =================
app.get('/', (req, res) => res.send("邮件服务运行中"));

// ================= 4. 启动服务 =================
app.listen(port, '0.0.0.0', () => console.log(`服务启动，端口 ${port}`));
