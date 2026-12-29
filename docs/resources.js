"use strict";

// Downloads and previews use the same three on-demand public files.
const fileBase = document.body.dataset.files || "";
const localFile = location.protocol === "file:" && window.localUrl;
const shelf = find(".shelf");
const dialog = find("dialog");
const detail = find(".detail");
const selectors = ["topic", "level", "format"].map((k) => find("#" + k));
const tabs = all("[data-kind]");
const isSeries = (item) => !!item.lessons;
const formats = (item) => item.formats || item.files.map(([type]) => type);
let kind = "all";
let opener;

function shopUrl(link) {
  if (!link) return "";
  try {
    const u = new URL(link);
    if (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      /(^|\.)(xiaohongshu\.com|xhslink\.com)$/.test(u.hostname) &&
      u.pathname !== "/"
    )
      return u.href;
  } catch {}
  return "";
}
function element(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}
function browse(item, label, cls) {
  const a = element("a", cls, label);
  a.href = "?lesson=" + encodeURIComponent(item.id);
  a.addEventListener("click", (event) => {
    if (
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (!dialog.open) opener = a;
    history.pushState({ fromList: true }, "", a.href);
    showDetails();
  });
  return a;
}
function cover(item) {
  const box = element("div", "material-cover");
  const art = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  art.setAttribute("viewBox", "0 0 360 176");
  art.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(art.namespaceURI, "use");
  use.setAttribute("href", "#art-" + item.id);
  art.append(use);
  const badge = isSeries(item)
    ? element("span", "collection", "精品系列")
    : element("span", "", "免费");
  box.append(art, badge);
  return box;
}
function meta(item) {
  return element(
    "p",
    "meta",
    [item.level, item.topic, item.unit].join("  ·  "),
  );
}
function card(item) {
  const a = browse(item, "", "material");
  const body = element("div", "description");
  body.append(
    meta(item),
    element("h2", "", item.title),
    element("p", "summary", item.summary),
  );
  const foot = element("div", "card-foot");
  formats(item).forEach((fmt) => foot.append(element("span", "format", fmt)));
  foot.append(
    element("strong", "", isSeries(item) ? "查看目录 →" : "查看课件 →"),
  );
  body.append(foot);
  a.append(cover(item), body);
  return a;
}
function render() {
  const terms = find("#search").value.trim().toLowerCase().split(/\s+/);
  const [topic, level, format] = selectors.map((s) => s.value);
  const filtered = materials.filter((item) => {
    const text = [
      item.title,
      item.summary,
      item.level,
      item.topic,
      item.tags,
      ...formats(item),
      ...(item.lessons || []),
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!topic || item.topic === topic) &&
      (!level || item.level === level) &&
      (!format || formats(item).includes(format)) &&
      terms.every((term) => text.includes(term))
    );
  });
  for (const tab of tabs) {
    const key = tab.dataset.kind;
    tab.setAttribute("aria-pressed", String(key === kind));
    tab.dataset.total = String(
      filtered.filter((i) => matchesKind(i, key)).length,
    );
  }
  const result = filtered.filter((item) => matchesKind(item, kind));
  shelf.replaceChildren(...result.map(card));
  find(".result-line").hidden =
    !topic && !level && !format && !terms[0] && kind === "all";
  find("#count-info").textContent = "共 " + result.length + " 份资源";
  find(".empty").hidden = result.length > 0;
}
function matchesKind(item, key) {
  return key === "all" || (key === "series") === isSeries(item);
}
// Serve the lesson as bytes so the hosting service cannot append page analytics.
const lessonUrls = new Map();
async function renderFree(item) {
  if (!fileBase && !localFile) {
    detail.append(element("p", "notice", "免费课件即将开放下载。"));
    return;
  }
  const actions = element("div", "resource-actions");
  for (const [type, path, name] of item.files) {
    let url = localFile ? localFile(path) : fileBase + path;
    if (type === "HTML") {
      if (!localFile && !lessonUrls.has(path)) {
        const loading = element("p", "notice", "正在加载互动课件…");
        loading.setAttribute("role", "status");
        detail.append(loading);
        try {
          const response = await fetch(url, {
            signal: AbortSignal.timeout(30000),
          });
          if (!response.ok) throw Error();
          const bytes = await response.arrayBuffer();
          if (!loading.isConnected) return;
          lessonUrls.set(
            path,
            URL.createObjectURL(
              new Blob([bytes], { type: "text/html;charset=utf-8" }),
            ),
          );
          loading.remove();
        } catch {
          const retry = element("button", "btn outline", "重新加载");
          retry.onclick = showDetails;
          loading.replaceChildren("课件加载失败，请检查网络。", retry);
          return;
        }
      }
      if (!localFile) url = lessonUrls.get(path);
      const preview = element("button", "btn outline", "在线试课");
      preview.onclick = () => {
        const frame = element("iframe", "player");
        frame.title = item.title;
        frame.setAttribute("sandbox", "allow-scripts");
        frame.referrerPolicy = "no-referrer";
        frame.src = url;
        const back = element("button", "btn outline", "返回课件介绍");
        back.onclick = showDetails;
        const bar = element("div", "player-bar");
        bar.append(back, element("h2", "", item.title));
        bar.lastChild.id = "resource-title";
        detail.replaceChildren(bar, frame);
        dialog.classList.add("playing");
        dialog.scrollTop = 0;
        back.focus();
      };
      actions.append(preview);
    }
    const a = element("a", "btn solid", "下载 " + type);
    a.href = url;
    a.download = name;
    actions.append(a);
  }
  detail.append(
    actions,
    element(
      "p",
      "help",
      item.files[0][0] === "HTML"
        ? "下载 HTML 后，用电脑浏览器打开即可上课。"
        : item.files[0][0] === "PDF"
          ? "下载 PDF 后可打印练习，或在自在课堂中打开。"
          : "用 PowerPoint 打开，或导入自在课堂进行静态演示。",
    ),
  );
}
function renderSeries(item) {
  const list = element("ol", "contents");
  for (const title of item.lessons) list.append(element("li", "", title));
  detail.append(element("h3", "", "系列目录"), list);
  const actions = element("div", "resource-actions");
  const link = shopUrl(item.shop);
  if (link) {
    const shop = element("a", "btn shop", "去小红书查看商品 ↗");
    shop.href = link;
    shop.target = "_blank";
    shop.rel = "noopener noreferrer";
    actions.append(shop);
    detail.append(
      actions,
      element(
        "p",
        "help",
        "本系列单独付费，价格、使用范围与交付方式见小红书商品页。",
      ),
    );
  } else {
    detail.append(
      actions,
      element("p", "notice", "付费系列筹备中，计划在小红书橱窗上架。"),
    );
  }
}
function showDetails() {
  const id = new URL(location.href).searchParams.get("lesson");
  const item = materials.find((i) => i.id === id);
  if (!item) {
    dialog.close();
    document.title = "中文教学资源 · 自在课堂 LessonDesk";
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    return;
  }
  document.title = item.title + " · 自在课堂";
  dialog.classList.remove("playing");
  const title = element("h2", "", item.title);
  title.id = "resource-title";
  detail.replaceChildren(meta(item), title, element("p", "", item.summary));
  if (isSeries(item)) renderSeries(item);
  else {
    const example = element("div", "example-box");
    example.append(
      element("h3", "", "课堂示例"),
      element("p", "", item.prompt),
      element("p", "", item.model),
    );
    detail.append(example, element("p", "tip", item.tip));
    renderFree(item);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector("form button").focus();
}
function dismiss() {
  if (history.state?.fromList) history.back();
  else {
    history.replaceState(null, "", location.pathname);
    showDetails();
  }
}
dialog.querySelector("form").onsubmit = (event) => {
  event.preventDefault();
  dismiss();
};
dialog.oncancel = (event) => {
  event.preventDefault();
  dismiss();
};
window.addEventListener("popstate", showDetails);
selectors.forEach((select, i) => {
  const values = materials.flatMap(
    (item) => [item.topic, item.level, formats(item)][i],
  );
  for (const value of new Set(values)) select.add(new Option(value, value));
  select.onchange = render;
});
for (const tab of tabs)
  tab.onclick = () => {
    kind = tab.dataset.kind;
    render();
  };
find("#search").oninput = render;
find(".clear").onclick = () => {
  find("#search").value = "";
  selectors.forEach((s) => (s.value = ""));
  kind = "all";
  render();
  tabs[0].focus();
};
render();
showDetails();
