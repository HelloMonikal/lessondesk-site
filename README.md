# LessonDesk

[产品主页](https://zzclass.cc/) · [版本与下载](https://github.com/HelloMonikal/lessondesk-site/releases)

自在课堂 LessonDesk 是独立语言教师的本地教学工作台。教师可以按主题整理课件，在浏览器里切换教材与互动练习，课后再为每位学生记下进度。支持 Apple 芯片 Mac 和 Windows x64。

请在[官网首屏下载按钮](https://zzclass.cc/#download)选择 Mac 版 DMG 或 Windows 版 EXE。校验值见对应版本的 SHA256SUMS.txt。GitHub 自动生成的 Source code 压缩文件只含网站文件。

## 网站维护

GitHub Pages 从 `main` 的 `/docs` 发布。页面使用相对路径，无需构建。用静态 HTTP 服务打开 `docs/` 目录即可预览。互动示例课使用虚构学生和自制内容，刷新即重置。

主下载按钮是 Cloudflare R2 桶的自定义域名 `dl.zzclass.cc`，直接写在 `docs/index.html`：`https://dl.zzclass.cc/LessonDesk-<版本号>-<arm64.dmg|x64.exe>`。`release-state` 的 `data-version` 和显示文案同步改。不再有网盘备用链接。页面上不写云厂商的名字。GitHub Release 只用于「更新说明与文件校验」（`#releases`）。首屏标题下的主按钮直接是「下载 Mac 版」「下载 Windows 版」，下方就是《安装与首次打开说明》的飞书文档入口（`#install-guide`，指向 https://my.feishu.cn/wiki/LdEMwWwzLiNNWrkoynDcSdiB6Hd ）。导航和 Free 卡片的通用下载 CTA 直接指向安装包，不再跳到页底；`site.js` 会按当前系统选择 Mac / Windows 安装包（无 JavaScript 时默认 Mac DMG，手动点首屏的两个平台按钮即可）。页面尾部有 Cloudflare Web Analytics 的统计 snippet（site token f23033d6…，无 Cookie 页面统计，在 Cloudflare 后台 Web Analytics 查看）。

发新版：LessonDesk 仓库 push 版本 tag 后，`Build Installers` workflow 会自动构建、上传 R2、改本仓库的版本号/两个主链接/`tests/smoke.cjs` 的 `fallback`，并建 lessondesk-site 的 GitHub Release。手动改时可照同样的位置改，然后 `node tests/smoke.cjs`。

## 本地检查

在已安装 Node.js、Playwright 和 Google Chrome 的环境里运行 `node tests/smoke.cjs`。测试使用临时浏览器会话和模拟请求，不上传文件。通过环境变量 `LESSONDESK_SCREENSHOTS` 指定截图输出目录。

## 教学资源中心

[教学资源](https://zzclass.cc/resources.html) 页面标题标注「（自用课件）」，只提供三个随软件附送的示例。文件位于 [docs/samples](docs/samples)，用户点击试课或下载时才加载。发布前核对它们与软件内置文件的 SHA-256 一致。

- [互动汉字课](https://zzclass.cc/resources.html?lesson=words) 支持在线试课和 HTML 下载。源文件按原始字节保存为 words.bin，避免托管平台向课件添加网页统计脚本。预览和下载使用同一份 HTML 数据。
- [奶茶试听课](https://zzclass.cc/resources.html?lesson=milk-tea) 提供 PPTX。
- [图词练习纸](https://zzclass.cc/resources.html?lesson=pairs) 提供 PDF。
- [目录数据](docs/catalog.js) 中的精品系列仅展示课程目录。商品上架前保留空的 shop 字段。不要将付费文件、私有链接或凭据写入公开仓库。

离线检查依次执行 `node scripts/preview-resources.cjs`、`node tests/resources.cjs` 和 `node tests/smoke.cjs`。预览目录 test-results 仅供测试，发布目录始终为 docs。

## 匿名操作统计

仅在 zzclass.cc 生效。未接入服务时 `_ldstats/status.json` 返回关闭状态，访问和下载仍可正常使用。服务启用后，仅提交固定操作代号或页面类别与上次访问间隔，不提交网址参数、来源、课件内容或访客标识。浏览器只为此功能保存上次访问日和关闭偏好。页脚可关闭操作统计，也尊重 DNT 和 GPC。原有 Cloudflare Web Analytics 独立运行。

访客按北京时间估算，跨设备或清除浏览器数据可能重复计数。下载统计为按钮点击。运行 `node tests/metrics.cjs` 可离线核验上报范围和关闭开关。
