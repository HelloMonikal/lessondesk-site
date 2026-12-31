"use strict";

const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];

function setupNavigation() {
  const menu = find(".toggle");
  const header = find(".site-header");
  menu.hidden = false;
  function expand(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.querySelector("use").setAttribute("href", "./assets/symbols.svg#" + (open ? "close" : "menu"));
  }

  menu.addEventListener("click", (event) => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    expand(open);
    if (open && event.detail === 0) find("#nav a").focus();
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target)) expand(false);
  });
  header.addEventListener("focusout", (event) => {
    if (!header.contains(event.relatedTarget)) expand(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      expand(false);
      menu.focus();
    }
  });
}

function setupLesson() {
  const steps = all("[data-step]");
  const sheets = all(".stage > section");
  const tabs = all("[data-page]");
  const slides = all(".slide");
  const answers = all(".quiz button");
  const captions = ["课件库", "独立课堂", "我的学生"];
  const tips = ["可以从任意一份课件开始。", "点击上方标签切换课件。", "只有确认完成才会更新进度。"];
  let step = 0;
  let page = 0;
  let completed = false;
  let correct = false;

  function render() {
    steps.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === step));
      sheets[i].hidden = i !== step;
    });
    tabs.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === page));
      slides[i].hidden = i !== page;
    });
    find("#caption").textContent = "LessonDesk · " + captions[step];
    find("#tip").textContent = step === 2 && completed ? "本节课已完成。" : tips[step];
    const actions = ["进入课堂", "结束课堂", completed ? "再体验一次" : "标记完成"];
    find("#forward span").textContent = actions[step];
    find("#count").textContent = completed ? "已完成 4 / 8 节" : "已完成 3 / 8 节";
    find("#progress").value = completed ? 4 : 3;
    find("#note").textContent = correct
      ? "课堂备注　会用「杯」点茶了，下次练习问价格。"
      : "课堂备注　下次用菜单练习问价格。";
    find("#next-lesson").textContent = completed
      ? "下一节课　第 5 课 · 一杯茶多少钱？"
      : "标记完成后，看看下一节课的安排。";
  }

  function reset() {
    step = page = 0;
    completed = correct = false;
    answers.forEach(button => button.removeAttribute("aria-pressed"));
    find("#blank").textContent = "___";
    find("#feedback").textContent = "选一个量词，补全句子。";
    render();
  }

  steps.forEach((button, index) => button.addEventListener("click", () => {
    step = index;
    render();
  }));
  all("[data-open]").forEach((card, index) => card.addEventListener("click", () => {
    step = 1;
    page = index;
    render();
    tabs[page].focus({ preventScroll: true });
  }));
  tabs.forEach((tab, index) => tab.addEventListener("click", () => {
    page = index;
    render();
  }));
  answers.forEach(button => button.addEventListener("click", () => {
    const answer = button.textContent;
    correct = answer === "杯";
    answers.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    find("#blank").textContent = correct ? answer : "___";
    find("#feedback").textContent = correct ? "答对了！一杯绿茶。" :
      (answer === "本" ? "「本」用来数书。再试一次吧。" : "「张」可以用来数纸。再试一次吧。");
  }));
  find("#restart").addEventListener("click", reset);
  find("#forward").addEventListener("click", () => {
    if (step === 2 && completed) return reset();
    if (step === 2) completed = true;
    else step += 1;
    render();
    if (step === 1) tabs[page].focus({ preventScroll: true });
  });
  render();
  find("#lesson").hidden = false;
}

function setupDirectDownloads() {
  const mac = find("#installer");
  const win = find("#installer-win");
  if (!mac || !win) return;
  const forWindows = /Windows/i.test(navigator.userAgent);
  for (const link of all("[data-download-auto]")) {
    link.href = forWindows ? win.href : mac.href;
    link.dataset.download = forWindows ? "win" : "mac";
    link.title = forWindows
      ? "直接下载 Windows x64 安装包"
      : "直接下载 Mac（Apple 芯片）安装包";
  }
}

setupNavigation();
setupDirectDownloads();
const activation = find("#activation");
if (activation) {
  const revealActivation = () => {
    if (location.hash === "#activation") activation.open = true;
  };
  revealActivation();
  window.addEventListener("hashchange", revealActivation);
  find('a[href="#activation"]').addEventListener("click", () => { activation.open = true; });
}
if (find("#lesson")) setupLesson();
