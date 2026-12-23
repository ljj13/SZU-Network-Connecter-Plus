import { detectAreas, login, newLogin, loginTeachingArea } from './login-post.js';
import { show, hide, warn } from './animation.js';

const securityText = '*账号信息仅保存于本地，以保证隐私安全';
const stage1 = document.querySelector('.stage-1');
const stage2 = document.querySelector('.stage-2');
const tips = stage2.querySelector('.tips');
const cidInput = stage2.querySelector('.card-id');
const pwInput = stage2.querySelector('.password');
const area = stage2.querySelector('.area');
const autoOption = area.options[0];
const buttons = [...stage2.querySelectorAll('.button-wrapper button')];
const authenticate = {
  wifi: signal => login('wifi', signal),
  dorm: newLogin,
  teaching: loginTeachingArea,
};

let transition;
let detection;
let activeLogin;

// 每次只显示一个按钮，编辑或切换区域时取消旧的延时切换。
function render(state, message = '', next, delay) {
  clearTimeout(transition);
  for (const button of buttons) {
    const current = button.classList.contains(`${state}-button`);
    button.classList.toggle('none', !current);
    button.disabled = !current || !button.classList.contains('clickable');
    button.style.opacity = current ? 1 : 0;
  }
  tips.textContent = message;
  if (next) transition = setTimeout(() => render(next, message), delay);
}

function isSaved() {
  return /^\d+$/.test(cidInput.value) && pwInput.value.length > 0
    && cidInput.value === localStorage.getItem('cid')
    && pwInput.value === localStorage.getItem('password');
}

function refreshForm() {
  if (activeLogin) {
    activeLogin.abort();
    activeLogin = null;
  }
  if (isSaved()) render('login');
  else render('save', securityText);
}

function detect() {
  detection?.controller.abort();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  autoOption.textContent = '自动识别中…';
  const result = detectAreas(controller.signal).then(matches => {
    const match = matches.length === 1 ? matches[0] : null;
    if (detection?.controller === controller) {
      autoOption.textContent = match
        ? `自动 · ${area.querySelector(`option[value="${match}"]`).textContent}`
        : matches.length ? '多个区域，请选择' : '未识别，请选择';
    }
    return match;
  }).finally(() => clearTimeout(timer));
  detection = { controller, result, started: Date.now() };
  return result;
}

function openForm(delay = 0) {
  show(stage2, { delay });
  show(tips, { delay: delay + 300 });
  refreshForm();
  detect();
}

cidInput.value = localStorage.getItem('cid') || '';
pwInput.value = localStorage.getItem('password') || '';
if (cidInput.value || pwInput.value) {
  openForm();
} else {
  show(stage1);
  stage1.querySelector('.fill-button').addEventListener('click', () => {
    const nextButton = stage1.querySelector('.next-button');
    nextButton.style.width = '800px';
    nextButton.style.height = '800px';
    hide(stage1, { duration: 500, delay: 500 });
    openForm(500);
  }, { once: true });
}

for (const input of [cidInput, pwInput]) {
  input.addEventListener('input', refreshForm);
}
area.addEventListener('change', () => {
  refreshForm();
  if (area.value === 'auto') detect();
  else {
    detection?.controller.abort();
    detection = null;
    autoOption.textContent = '自动识别';
  }
});

stage2.querySelector('.save-button').addEventListener('click', () => {
  const cardId = cidInput.value.trim();
  const validCard = /^\d+$/.test(cardId);
  if (!validCard) warn(cidInput);
  if (!pwInput.value) warn(pwInput);
  if (!validCard || !pwInput.value) {
    render('save', !validCard ? '请输入数字卡号' : '请输入密码');
    return;
  }
  cidInput.value = cardId;
  localStorage.setItem('cid', cardId);
  localStorage.setItem('password', pwInput.value);
  render('saved', '', 'login', 800);
});

async function startLogin() {
  if (activeLogin) return;
  if (!isSaved()) return refreshForm();

  const controller = new AbortController();
  activeLogin = controller;
  render('loading', area.value === 'auto' ? '正在确认网络区域…' : '');
  let timer;
  try {
    let target = area.value;
    if (target === 'auto') {
      // 复用刚打开弹窗时的识别结果，重试或停留过久时重新识别。
      target = !detection || Date.now() - detection.started > 10000
        ? await detect() : await detection.result;
      if (activeLogin !== controller) return;
      if (!target) {
        render('retry', '请手动选择网络区域，或点击重试重新识别');
        return;
      }
    }
    if (!isSaved()) return refreshForm();
    tips.textContent = '正在登录…';
    timer = setTimeout(() => controller.abort(), 8000);
    const result = await authenticate[target](controller.signal);
    if (activeLogin !== controller) return;
    if (result.type) render('logined', result.msg);
    else render('error', result.msg, 'retry', 1200);
  } catch (error) {
    if (activeLogin !== controller) return;
    let message = error.message;
    if (controller.signal.aborted) message = '登录超时，请检查网络后重试';
    else if (error instanceof TypeError) message = '连接失败，请检查网络或切换区域';
    else if (error instanceof SyntaxError) message = '认证返回格式异常，请确认网络区域';
    render('error', message, 'retry', 1200);
  } finally {
    clearTimeout(timer);
    controller.abort();
    if (activeLogin === controller) {
      activeLogin = null;
      detection = null;
    }
  }
}

for (const selector of ['.login-button', '.retry-button']) {
  stage2.querySelector(selector).addEventListener('click', startLogin);
}
