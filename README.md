# LessonDesk

[产品主页](https://hellomonikal.github.io/lessondesk-site/) · [版本与下载](https://github.com/HelloMonikal/lessondesk-site/releases)

自在课堂 LessonDesk 是独立语言教师的本地教学工作台。教师可以按主题整理课件，在浏览器里切换教材与互动练习，课后再为每位学生记下进度。支持 Apple 芯片 Mac 和 Windows x64。

请在[官网下载区](https://hellomonikal.github.io/lessondesk-site/#download)选择 Mac 版 DMG 或 Windows 版 EXE。校验值见对应版本的 SHA256SUMS.txt。GitHub 自动生成的 Source code 压缩文件只含网站文件。

## 网站维护

GitHub Pages 从 `main` 的 `/docs` 发布。页面使用相对路径，无需构建。用静态 HTTP 服务打开 `docs/` 目录即可预览。互动示例课使用虚构学生和自制内容，刷新即重置。

主下载按钮是 Cloudflare R2 桶的自定义域名 `dl.zzclass.cc`，直接写在 `docs/index.html`：`https://dl.zzclass.cc/LessonDesk-<版本号>-<arm64.dmg|x64.exe>`。`release-state` 的 `data-version` 和显示文案同步改。不再有网盘备用链接。页面上不写云厂商的名字。GitHub Release 只用于「更新说明与文件校验」（`#releases`）。下载区下方有《安装与首次打开说明》的飞书文档入口（`#install-guide`，指向 https://my.feishu.cn/wiki/LdEMwWwzLiNNWrkoynDcSdiB6Hd ）。页面尾部有 Cloudflare Web Analytics 的统计 snippet（site token f23033d6…，无 Cookie 页面统计，在 Cloudflare 后台 Web Analytics 查看）。

发新版：LessonDesk 仓库 push 版本 tag 后，`Build Installers` workflow 会自动构建、上传 R2、改本仓库的版本号/两个主链接/`tests/smoke.cjs` 的 `fallback`，并建 lessondesk-site 的 GitHub Release。手动改时可照同样的位置改，然后 `node tests/smoke.cjs`。

## 本地检查

在已安装 Node.js、Playwright 和 Google Chrome 的环境里运行 `node tests/smoke.cjs`。测试使用临时浏览器会话和模拟请求，不上传文件。通过环境变量 `LESSONDESK_SCREENSHOTS` 指定截图输出目录。
