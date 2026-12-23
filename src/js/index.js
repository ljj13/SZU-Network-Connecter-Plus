import { login, newLogin, loginTeachingArea } from './login-post.js';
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
  autoOption.textContent = '自动登录';
  if (activeLogin) {
    activeLogin.abort();
    activeLogin = null;
  }
  if (isSaved()) render('login');
  else render('save', securityText);
}

function openForm(delay = 0) {
  show(stage2, { delay });
  show(tips, { delay: delay + 300 });
  refreshForm();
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
area.addEventListener('change', refreshForm);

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

function areaName(target) {
  return area.querySelector(`option[value="${target}"]`).textContent;
}

// 忽略先到的失败，等任一区域成功。全部失败时保留明确的认证提示。
async function loginAutomatically(signal) {
  const failures = [];
  const attempts = Object.entries(authenticate).map(async ([target, submit]) => {
    const result = await submit(signal);
    if (result.type) return { ...result, target };
    failures.push(`${areaName(target)}：${result.msg}`);
    throw new Error(result.msg);
  });
  try {
    return await Promise.any(attempts);
  } catch (error) {
    if (failures.length) return { type: false, msg: failures.join('；') };
    if (signal.aborted) throw error;
    return { type: false, msg: '各区域均未登录成功，请检查校园网连接或手动选择区域重试' };
  }
}

async function startLogin() {
  if (activeLogin) return;
  if (!isSaved()) return refreshForm();

  const controller = new AbortController();
  activeLogin = controller;
  const target = area.value;
  render('loading', '正在登录…');
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const result = target === 'auto'
      ? await loginAutomatically(controller.signal)
      : await authenticate[target](controller.signal);
    if (activeLogin !== controller) return;
    if (result.type) {
      if (target === 'auto') autoOption.textContent = `自动 · ${areaName(result.target)}`;
      render('logined', result.msg);
    } else {
      render('error', result.msg, 'retry', 1200);
    }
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
    if (activeLogin === controller) activeLogin = null;
  }
}

for (const selector of ['.login-button', '.retry-button']) {
  stage2.querySelector(selector).addEventListener('click', startLogin);
}
