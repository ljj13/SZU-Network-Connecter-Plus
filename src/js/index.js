import { login, newLogin, loginTeachingArea } from './login-post.js';

const popup = document.querySelector('.popup');
const cidInput = popup.querySelector('.card-id');
const pwInput = popup.querySelector('.password');
const action = popup.querySelector('.action');
const actionIcon = action.querySelector('use');
const actionText = action.querySelector('span');
const feedbackIcon = popup.querySelector('.feedback use');
const tips = popup.querySelector('.tips');

const authenticate = {
  'Wi-Fi': signal => login('wifi', signal),
  宿舍区: newLogin,
  教学区: loginTeachingArea,
};

const states = {
  edit:    { label: '保存', icon: 'save', feedback: 'pc' },
  invalid: { label: '保存', icon: 'save', feedback: 'alert' },
  ready:   { label: '一键登录', icon: 'login', feedback: 'pc' },
  busy:    { label: '登录中', icon: 'spinner', feedback: 'signal' },
  done:    { label: '已登录', icon: 'check', feedback: 'signal' },
  error:   { label: '重试', icon: 'retry', feedback: 'alert' },
};

let activeLogin;

function render(state, message) {
  const { label, icon, feedback } = states[state];
  popup.dataset.state = state;
  action.disabled = state === 'busy' || state === 'done';
  actionIcon.setAttribute('href', `#icon-${icon}`);
  actionText.textContent = label;
  feedbackIcon.setAttribute('href', `#icon-${feedback}`);
  tips.textContent = message;
  tips.scrollTop = 0;
}

function isSaved() {
  return /^\d+$/.test(cidInput.value) && pwInput.value.length > 0
    && cidInput.value === localStorage.getItem('cid')
    && pwInput.value === localStorage.getItem('password');
}

function refreshForm() {
  activeLogin?.abort();
  activeLogin = null;
  cidInput.removeAttribute('aria-invalid');
  pwInput.removeAttribute('aria-invalid');
  if (isSaved()) {
    render('ready', '账号信息已保存在本机');
  } else {
    render('edit', localStorage.getItem('cid') ? '修改后请先保存' : '请输入校园卡号和密码');
  }
}

function saveAccount() {
  const cardId = cidInput.value.trim();
  const validCard = /^\d+$/.test(cardId);
  if (!validCard || !pwInput.value) {
    const input = validCard ? pwInput : cidInput;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    render('invalid', validCard ? '请输入密码' : '请输入数字卡号');
    return;
  }
  cidInput.value = cardId;
  localStorage.setItem('cid', cardId);
  localStorage.setItem('password', pwInput.value);
  render('ready', '已保存，可以登录');
}

// 忽略先到的失败，等任一区域成功。全部失败时保留明确的认证提示。
async function loginAutomatically(signal) {
  const failures = [];
  const attempts = Object.entries(authenticate).map(async ([name, submit]) => {
    const result = await submit(signal);
    if (result.type) return { type: true, msg: `${name} · ${result.msg}` };
    failures.push(`${name}：${result.msg}`);
    throw new Error(result.msg);
  });
  try {
    return await Promise.any(attempts);
  } catch (error) {
    if (failures.length) return { type: false, msg: failures.join('；') };
    if (signal.aborted) throw error;
    return { type: false, msg: '各区域均未登录成功，请检查校园网连接后重试' };
  }
}

async function startLogin() {
  if (activeLogin) return;
  if (!isSaved()) return refreshForm();

  const controller = new AbortController();
  activeLogin = controller;
  render('busy', '正在连接校园网…');
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const result = await loginAutomatically(controller.signal);
    if (activeLogin !== controller) return;
    if (result.type) render('done', result.msg);
    else render('error', result.msg);
  } catch (error) {
    if (activeLogin !== controller) return;
    const message = controller.signal.aborted ? '登录超时，请检查校园网连接后重试' : error.message;
    render('error', message);
  } finally {
    clearTimeout(timer);
    controller.abort();
    if (activeLogin === controller) activeLogin = null;
  }
}

cidInput.value = localStorage.getItem('cid') || '';
pwInput.value = localStorage.getItem('password') || '';
refreshForm();

for (const input of [cidInput, pwInput]) {
  input.addEventListener('input', refreshForm);
}

action.addEventListener('click', () => {
  const state = popup.dataset.state;
  if (state === 'edit' || state === 'invalid') saveAccount();
  else if (state === 'ready' || state === 'error') startLogin();
});
