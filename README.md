# LessonDesk

[产品主页](https://hellomonikal.github.io/lessondesk-site/) · [版本与下载](https://github.com/HelloMonikal/lessondesk-site/releases)

LessonDesk 是独立语言教师的本地教学工作台。教师可以按主题整理课件，在独立窗口里切换教材与互动练习，课后再为每位学生记下进度。首版面向搭载 Apple 芯片的 Mac。

这个仓库用于发布介绍页和 Mac 安装包。GitHub 自动生成的 Source code 压缩文件只含网站文件。安装应用请在 Releases 中查找 DMG。

## 网站维护

GitHub Pages 从 `main` 的 `/docs` 发布。页面使用相对路径，无需构建。用静态 HTTP 服务打开 `docs/` 目录即可预览。互动示例课使用虚构学生和自制内容，刷新即重置。

页面通过 GitHub 的公开 API 检查本仓库最近 10 条发布记录。它采用其中第一份匹配的已上传 DMG，也会标出公开预发布版。文件名需以 `LessonDesk` 开头，包含 `arm64`、`AppleSilicon` 或 `universal`，并以 `.dmg` 结尾，例如 `LessonDesk-1.0.0-arm64.dmg`。发布新包无需修改网页。仅在准备好对外分发时公开 Release。没有合适的文件或查询失败时，页面保留 Releases 入口。

## 本地检查

在已安装 Node.js、Playwright 和 Google Chrome 的环境里运行 `node tests/smoke.cjs`。测试使用临时浏览器会话和模拟请求，不上传文件。通过环境变量 `LESSONDESK_SCREENSHOTS` 指定截图输出目录。
