const express = require('express');
const nodemailer = require('nodemailer');
const app = express();
const port = process.env.PORT || 10000;

// 解析 json 请求体
app.use(express.json());

// 邮件发送配置
const transporter = nodemailer.createTransport({
  host: 'smtp.qq.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.QQ_EMAIL,
    pass: process.env.QQ_EMAIL_PASS
  }
});

// 发邮件接口
app.post('/api/send_mail', async (req, res) => {
  console.log("【调试】收到发邮件请求，进入接口");
  try {
    const { to, subject, text } = req.body;
    console.log("【调试】收件人：", to, "主题：", subject);

    const info = await transporter.sendMail({
      from: process.env.QQ_EMAIL,
      to,
      subject,
      text
    });

    console.log("【调试】邮件发送成功：", info.messageId);
    return res.json({ ok: true, msg: "发送成功", messageId: info.messageId });
  } catch (err) {
    console.error("【调试】发送失败：", err);
    return res.json({ ok: false, msg: "发送失败", error: err.message });
  }
});

app.listen(port, () => {
  console.log(`服务启动，监听端口 ${port}`);
});
