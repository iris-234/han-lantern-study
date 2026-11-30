# 汉灯夜话 GitHub Pages 前端

本包保留最新版的情境引导、四张文化阅读卡片、调光体验、中英文切换和七题问卷。仅两道简单知识题计分，其他题用于了解数字文化体验和线上线下参观衔接需求。

## 当前配置与验收状态

页面可以作为静态网站部署到 GitHub Pages，图片与脚本使用相对路径，也适用于仓库子路径。

本版已将 `config.js` 配置为独立 Supabase 收集服务：

`https://hpojbrygreyqtfbkrcsp.supabase.co/functions/v1/han-lantern-collector`

**填写地址不等于完成云端验收。**本次文件更新只完成前端地址配置；云端函数、持久保存、GitHub Pages 跨域及实际手机提交仍须按后面的流程确认。页面会检查服务状态，并且只有收到本次会话的匹配保存回执才显示成功；连接失败或回执丢失时不会假称已保存。

参与者仍可下载匿名 JSON 反馈文件，或使用“查看或复制回答备份”复制内容。这些备份操作**不会自动发给小组**，需另外交给组织者；它们也不会被页面显示为在线提交成功。页面不再调用此前被拦截的托管域名。

## 发布页面

1. 发布目标为 `iris-234/han-lantern-study`。仅上传下方列出的六个网页文件，不要上传 `tests`、班级名单、联系方式、反馈数据或报告。
2. 将网页文件放在仓库根目录，保留 `assets` 文件夹。不要只上传 ZIP。
3. 在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存。
4. 等待 GitHub 提供正式 Pages 地址，再在电脑和同学实际使用的手机浏览器中验证。GitHub Pages 换了托管入口，但不能保证所有网络环境都可访问。
5. `.nojekyll` 用于让本项目按普通静态文件发布；无需安装依赖或运行构建命令。

官方说明：https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages

## 已配置的收集接口

GitHub Pages 负责 HTML、CSS、JavaScript 等静态内容，不能直接运行原先的服务端接口或数据库。原 `/api/status`、`/api/feedback` 和受保护的管理导出功能必须由独立服务提供。

`feedbackBaseUrl` 是该云函数的完整基础地址，而不是 Supabase 项目首页地址。它是公开地址，**不能填写密钥、密码或管理员令牌**。若改为空字符串、格式错误或不安全的远程 HTTP 地址，页面只提供本地备份，不发送请求。

前端与独立服务的约定：

- `GET https://hpojbrygreyqtfbkrcsp.supabase.co/functions/v1/han-lantern-collector/api/status?version=V3.2&session=<随机会话标识>` 返回 `ok: true`、`version: "V3.2"`、`question_set: "digital-culture7-v2"`，以及服务端签发的 `token`。
- `POST https://hpojbrygreyqtfbkrcsp.supabase.co/functions/v1/han-lantern-collector/api/feedback` 接收现有七题记录，内容类型为 JSON，并使用 `X-Study-Token` 请求头。只有响应中 `ok` 与 `saved` 均为 `true`、`receipt_id` 与本次会话标识一致时，页面才显示保存成功。
- 服务应允许 GitHub Pages 来源 `https://iris-234.github.io` 的 `GET`、`POST` 和跨域预检 `OPTIONS`，以及 `Content-Type`、`X-Study-Token` 请求头。来源不包含仓库路径。前端不使用登录 Cookie，也不携带 Supabase 管理密钥。
- 服务端应验证同意选项、题目版本、答案范围和会话令牌，重算知识题得分，避免重复计数，并保护组织者的查看与导出入口。试用记录和真实调研记录继续分开。

## 超时与重试

首次实际开始发送时，前端固定本次完整回答并锁定反馈选项。若网络中断或保存回执丢失，重试会使用同一份回答，包括相同的用时等字段，只刷新请求头中的会话令牌。后端必须以会话标识去重，并核对完整规范化记录：相同内容重试返回原成功回执，不新增记录；不同内容返回冲突，不覆盖旧记录。

状态检查超时为8秒，提交流程超时为20秒。收到成功回执前，页面不会断言“已经收到”或“没有收到”。若请求曾开始发送而尚未确认，结束页保留“回收状态待确认”的提示和返回核对入口。请保留当前页面继续重试；本版不承诺刷新或换浏览器后恢复回答。

发送前下载或复制的备份对应当前表单；开始发送后的备份对应已固定的这一份回答。微信等内嵌浏览器若无法下载文件，可展开备份并使用复制按钮；自动复制失败时可手动长按或全选文本。

## 正式回收前的最低验收

先在 Pages 地址后添加 `?demo=1&group=B` 测试交互版本；使用 `?demo=1&group=A` 可测试图文版本。两者均标记为试用，数据中的 `study` 为 `0`。`?study=0` 也表示试用。正式招募分享不带这些参数的 Pages 地址，默认 `study` 为 `1`，并随机分到 A 或 B 组；不要把强制指定组别的链接描述为随机入口。

在朋友的实际手机和网络中完成“打开试用页面 → 完成体验 → 提交 → 看见保存回执”，并在收集端确认同一条记录确实存在且能够导出。技术测试不纳入正式样本。只有页面能打开或状态接口返回成功，不代表反馈已经保存。

## 文件

- `index.html`：体验页面，包含现有文化内容与七题问卷。
- `assets/han-lantern-night.png`：已有情境插图，来源与性质说明保留在页面折叠说明中。
- `config.js`：已配置的公开 Supabase 收集服务地址。
- `feedback-client.js`：接口连接及保存回执核验，不包含服务端。
- `.nojekyll`：GitHub Pages 静态发布标记。
- `README.md`：部署、接口及验收说明。

`tests` 仅为本地检查辅助目录，不部署到网站。

本包没有受访者数据、班级名单、管理员登录信息或账号密钥。下载的匿名回答文件也不应提交到公开仓库。
