# LessonDesk

[产品主页](https://hellomonikal.github.io/lessondesk-site/) · [版本与下载](https://github.com/HelloMonikal/lessondesk-site/releases)

自在课堂 LessonDesk 是独立语言教师的本地教学工作台。教师可以按主题整理课件，在浏览器里切换教材与互动练习，课后再为每位学生记下进度。支持 Apple 芯片 Mac 和 Windows x64。

请在[官网下载区](https://hellomonikal.github.io/lessondesk-site/#download)选择 Mac 版 DMG 或 Windows 版 EXE。校验值见对应版本的 SHA256SUMS.txt。GitHub 自动生成的 Source code 压缩文件只含网站文件。

## 网站维护

GitHub Pages 从 `main` 的 `/docs` 发布。页面使用相对路径，无需构建。用静态 HTTP 服务打开 `docs/` 目录即可预览。互动示例课使用虚构学生和自制内容，刷新即重置。

页面在本仓库最近 10 条公开发布记录中选择两个安装包均完整上传的最高版本。标签格式为 `v1.0.0-beta.1.4` 或 `v1.0.0`，Beta 需要标记为预发布。文件名为 `LessonDesk-<版本号>-arm64.dmg` 和 `LessonDesk-<版本号>-x64.exe`，文件名中的版本号不含 v。

发布后同步维护 `docs/index.html` 中的两个直链及 `release-state` 的版本号和显示文案，供版本查询失败或禁用 JavaScript 时使用。更新 `tests/smoke.cjs` 的基准版本和模拟版本后重新验证。

下载区还提供夸克网盘的备用链接（`#backup-mac` / `#backup-win`，目前指向 1.0.0-beta.1.4 的分享）。每次发新版本要同步替换这两个链接（和它们的分享文案）。

## 本地检查

在已安装 Node.js、Playwright 和 Google Chrome 的环境里运行 `node tests/smoke.cjs`。测试使用临时浏览器会话和模拟请求，不上传文件。通过环境变量 `LESSONDESK_SCREENSHOTS` 指定截图输出目录。
