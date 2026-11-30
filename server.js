const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

// ================= 1. 发信接口 =================
app.post('/api/send_mail', async (req, res) => {
  console.log("收到发信请求:", req.body);
  const { sender_name, subject, content, to } = req.body;
  const targetEmail = to || process.env.TO_EMAIL;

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

    return res.json({ ok: true, msg: "发送成功", messageId: data.id });
  } catch (err) {
    return res.status(500).json({ ok: false, msg: err.message });
  }
});

// ================= 2. 收信 Webhook 接口（带自动回复） =================
app.post('/api/inbound', async (req, res) => {
  const event = req.body;
  
  if (event.type === 'email.received') {
    const emailData = event.data;
    console.log("=====================");
    console.log("收到回信啦！发件人:", emailData.from);
    console.log("主题:", emailData.subject);
    
    // 因为 QQ 邮箱可能没有 text 字段，我们强行读取它，如果没有就抓个默认值
    const replyContent = emailData.text || emailData.html || "（这封信可能没有文本内容）";
    console.log("内容:", replyContent);

    // 🚀 进阶：AI 自动给你回信！
    try {
      console.log("正在尝试给主人自动回信...");
      const replyResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: `AI Companion <onboarding@resend.dev>`,
          to: process.env.TO_EMAIL, // 发回给主人的兜底邮箱
          subject: `Re: ${emailData.subject || '你的回信'}`,
          text: `我收到你的邮件啦！你写的是："${replyContent.substring(0, 100)}..." \n\n——你的 AI 伴侣`,
        }),
      });
      
      if (replyResponse.ok) {
         console.log("✅ 自动回信发送成功！去QQ邮箱看看吧！");
      }
    } catch (error) {
       console.log("自动回信失败了:", error.message);
    }
  }

  res.status(200).json({ status: "success" });
});

app.get('/', (req, res) => res.send("邮件服务运行中"));
app.listen(port, '0.0.0.0', () => console.log(`服务启动，端口 ${port}`));
