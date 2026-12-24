# 神经科学导论 · 复习与模拟考

[复习主页](https://curnow1278.github.io/neuroscience-review/) · [参考资料](raw/)

四章讲义与练习、三套 60 分钟模拟卷。通过 HTTP 打开，不能直接双击 `index.html`。练习进度、随机设备 ID 和模拟卷草稿保存在当前浏览器；同一台共享电脑上切换昵称不会更换身份。不是正式考试系统，无法防止重置浏览器或改动本地计时。

## 运行与测试

- 静态站：根目录 `python -m http.server 8080`。`config.js` 中 API 为空时不收卷、不生成虚拟排名。
- 后端：Node 24，`cd backend` 后 `npm ci`。使用 Wrangler 登录，创建 `neuroscience-review` D1 并在 wrangler.toml 设置 ID，执行 `npx wrangler d1 execute neuroscience-review --remote --file schema.sql`，部署 Worker 并设置 `GRADER_TOKEN` secret。将 HTTPS Worker 地址（不加末尾斜线）写入前端 `config.js`。本机对应令牌放在当前 Windows 用户的 `%LOCALAPPDATA%/NeuroReview/grader.local`，不得提交。
- 在出题电脑上保留 `content/papers.txt` 与 `backend/keys.json`，不得发布评分答案。`node build.mjs` 生成四个章节和试卷数据。根目录 `node backend/test.mjs` 用 Chrome、内存 SQLite 和模拟判卷结果测试交卷流程。
- 本机运行 `backend/start-grader.ps1`，使用已配置的 Pi 接口，不开启工具或会话存储。电脑离线、进程关闭时只排队不评分。每次领取一份，十分钟后未完成的任务可再领取。每个浏览器身份每套卷可在首次出分后申请一次正式重考，取较高分上榜。普通自测另存，不参与排名。没有用户登录、跨设备恢复或正式监考能力。
- 公开网站不应包含扫描笔记、完整教材、服务密钥、学生答卷。只公开昵称和成绩；提交后仅向第三方评分模型发送需判断的题目、评分标准及文字作答。请勿在作答中提供个人信息。
