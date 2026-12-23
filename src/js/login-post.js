const urls = {
  wifi: 'https://drcom.szu.edu.cn/a70.htm', // SZU_WLAN
  nth: 'http://172.30.255.2/0.htm', // 校园网有线连接 || SZU_CTC&CMCC
}
const keys = {
  wifi: '123456',
  nth: '%B5%C7%A1%A1%C2%BC', // “登  录”的gbk转ascii编码
}

const dormBaseUrl = 'http://172.30.255.42:801';
const teachingAreaBaseUrl = 'https://net.szu.edu.cn';

async function requestText(url, signal, options = {}) {
  const response = await fetch(url, {
    cache: 'no-store',
    credentials: 'omit',
    signal,
    ...options,
  });
  if (!response.ok) {
    throw new Error(`认证服务器返回 HTTP ${response.status}`);
  }
  // 部分 DrCOM 页面使用 GBK，fetch 的 text() 默认只按 UTF-8 解码。
  const contentType = response.headers.get('content-type') || '';
  if (/charset=\s*["']?(?:gbk|gb2312|gb18030)/i.test(contentType)) {
    return new TextDecoder('gb18030').decode(await response.arrayBuffer());
  }
  return response.text();
}

function teachingAreaFetch(path, params, signal) {
  const query = new URLSearchParams({ ...params, _: Date.now() });
  return requestText(`${teachingAreaBaseUrl}${path}?${query}`, signal);
}

async function teachingConfig(signal) {
  const page = await teachingAreaFetch('/srun_portal_pc', {
    ac_id: 1,
    theme: 'proyx',
  }, signal);
  return parseTeachingAreaConfig(page);
}

// 只检查认证页特征，不在识别请求中携带账号或密码。
export async function detectAreas(signal) {
  const probes = {
    wifi: async () => /DDDDD|Dr\.?COM|0MKKey/i.test(await requestText(urls.wifi, signal)),
    dorm: async () => /eportal|dr1003/i.test(await requestText(`${dormBaseUrl}/`, signal)),
    teaching: async () => Boolean(await teachingConfig(signal)),
  };
  const results = await Promise.allSettled(Object.values(probes).map(probe => probe()));
  return Object.keys(probes).filter((key, index) => results[index].value === true);
}

function loginFailure(message) {
  if (message === 'ldap auth error') message = '账号或密码错误';
  if (message === 'error hid') message = '登录行为异常，请过几分钟后再试';
  return { type: false, msg: message || '认证失败，请重试' };
}

export async function login(type, signal) {
  const params = new URLSearchParams({
    DDDDD: localStorage.getItem('cid'),
    upass: localStorage.getItem('password'),
  });
  // nth 的 0MKKey 已经按 GBK 编码，保留原值。
  const response = await requestText(urls[type], signal, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `${params}&0MKKey=${keys[type]}`,
  });
  if (response.includes('认证成功页') || response.includes('登录成功窗')) {
    return { type: true, msg: '登录成功😊' };
  }
  if (response.includes('信息页') || response.includes('信息返回窗')) {
    const match = /msga='([^']*)'/.exec(response);
    if (match && match[1]) return loginFailure(match[1]);
    if (type === 'nth') return { type: true, msg: '登录成功😊' };
  }
  return loginFailure('无法识别认证结果，请确认网络区域');
}

// 宿舍区宽带升级后的登录
export async function newLogin(signal) {
  const cid = localStorage.getItem('cid');
  const password = localStorage.getItem('password');
  const query = new URLSearchParams({
    callback: 'dr1003',
    login_method: 1,
    user_account: `,0,${cid}`,
    user_password: password,
    wlan_user_ip: '',
    wlan_user_ipv6: '',
    wlan_user_mac: '000000000000',
    wlan_ac_ip: '',
    wlan_ac_name: '',
    jsVersion: '4.1.3',
    terminal_type: 1,
    v: 10353,
    lang: 'zh',
  });
  const response = await requestText(`${dormBaseUrl}/eportal/portal/login?${query}`, signal);

  // 沿用宿舍区的 dr1003(...); 固定格式。
  let responseJson;
  try {
    responseJson = JSON.parse(response.substring(7, response.length - 2));
  } catch {
    return loginFailure('宿舍区认证返回格式异常');
  }
  if (responseJson.result === 1) {
    return { type: true, msg: '登录成功😊' };
  }
  if (responseJson.ret_code === 2) {
    return { type: true, msg: `登录成功😊：${responseJson.msg}` };
  }
  return loginFailure(responseJson.msg);
}

function parseTeachingAreaJsonp(responseText) {
  const start = responseText.indexOf('(');
  const end = responseText.lastIndexOf(')');
  if (start === -1 || end <= start) {
    throw new Error('教学区认证返回格式异常');
  }
  return JSON.parse(responseText.substring(start + 1, end));
}

function parseTeachingAreaConfig(pageText) {
  const getValue = (key) => {
    const match = pageText.match(new RegExp(`${key}\\s*:\\s*"([^"]*)"`));
    return match && match[1];
  };
  const acid = getValue('acid');
  const ip = getValue('ip');
  if (!acid || !ip) {
    throw new Error('无法获取教学区认证参数');
  }
  return {
    acid,
    ip,
    nas: getValue('nas') || '',
  };
}

function md5Bytes(bytes) {
  const shifts = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const constants = Array.from({ length: 64 }, (_, index) =>
    Math.floor(Math.abs(Math.sin(index + 1)) * 4294967296)
  );
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const bitLength = bytes.length * 8;
  for (let index = 0; index < 8; index += 1) {
    padded[paddedLength - 8 + index] = Math.floor(bitLength / (2 ** (index * 8))) & 0xff;
  }

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = new Uint32Array(16);
    for (let index = 0; index < 16; index += 1) {
      const wordOffset = offset + index * 4;
      words[index] =
        padded[wordOffset] |
        (padded[wordOffset + 1] << 8) |
        (padded[wordOffset + 2] << 16) |
        (padded[wordOffset + 3] << 24);
    }

    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let index = 0; index < 64; index += 1) {
      let value;
      let wordIndex;
      if (index < 16) {
        value = (b & c) | (~b & d);
        wordIndex = index;
      } else if (index < 32) {
        value = (d & b) | (~d & c);
        wordIndex = (5 * index + 1) % 16;
      } else if (index < 48) {
        value = b ^ c ^ d;
        wordIndex = (3 * index + 5) % 16;
      } else {
        value = c ^ (b | ~d);
        wordIndex = (7 * index) % 16;
      }

      const nextD = c;
      c = b;
      const sum = (a + value + constants[index] + words[wordIndex]) | 0;
      b = (b + ((sum << shifts[index]) | (sum >>> (32 - shifts[index])))) | 0;
      a = d;
      d = nextD;
    }

    a0 = (a0 + a) | 0;
    b0 = (b0 + b) | 0;
    c0 = (c0 + c) | 0;
    d0 = (d0 + d) | 0;
  }

  const result = new Uint8Array(16);
  [a0, b0, c0, d0].forEach((value, index) => {
    result[index * 4] = value & 0xff;
    result[index * 4 + 1] = (value >>> 8) & 0xff;
    result[index * 4 + 2] = (value >>> 16) & 0xff;
    result[index * 4 + 3] = (value >>> 24) & 0xff;
  });
  return result;
}

function hmacMd5(message, key) {
  const encoder = new TextEncoder();
  let keyBytes = encoder.encode(key);
  if (keyBytes.length > 64) {
    keyBytes = md5Bytes(keyBytes);
  }
  const paddedKey = new Uint8Array(64);
  paddedKey.set(keyBytes);
  const innerKey = paddedKey.map((value) => value ^ 0x36);
  const outerKey = paddedKey.map((value) => value ^ 0x5c);
  const messageBytes = encoder.encode(message);
  const inner = new Uint8Array(innerKey.length + messageBytes.length);
  inner.set(innerKey);
  inner.set(messageBytes, innerKey.length);
  const innerHash = md5Bytes(inner);
  const outer = new Uint8Array(outerKey.length + innerHash.length);
  outer.set(outerKey);
  outer.set(innerHash, outerKey.length);
  return Array.from(md5Bytes(outer), (value) => value.toString(16).padStart(2, '0')).join('');
}

function encodeTeachingAreaInfo(info, token) {
  const alphabet = 'LVoJPiCN2R8G90yg+hmFHuacZ1OWMnrsSTXkYpUq/3dlbfKwv6xztjI7DeBE45QA';
  const standardAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  const toWords = (value, includeLength) => {
    const words = [];
    for (let index = 0; index < value.length; index += 4) {
      words[index >> 2] =
        value.charCodeAt(index) |
        (value.charCodeAt(index + 1) << 8) |
        (value.charCodeAt(index + 2) << 16) |
        (value.charCodeAt(index + 3) << 24);
    }
    if (includeLength) words.push(value.length);
    return words;
  };

  const fromWords = (words) => words.map((value) =>
    String.fromCharCode(
      value & 0xff,
      (value >>> 8) & 0xff,
      (value >>> 16) & 0xff,
      (value >>> 24) & 0xff
    )
  ).join('');

  const values = toWords(JSON.stringify(info), true);
  const keys = toWords(token, false);
  if (keys.length < 4) keys.length = 4;
  const last = values.length - 1;
  let z = values[last];
  let y = values[0];
  const delta = 0x9e3779b9;
  let rounds = Math.floor(6 + 52 / (last + 1));
  let sum = 0;

  while (rounds > 0) {
    rounds -= 1;
    sum = (sum + delta) | 0;
    const e = (sum >>> 2) & 3;
    let index;
    for (index = 0; index < last; index += 1) {
      y = values[index + 1];
      let mix = (z >>> 5) ^ (y << 2);
      mix += ((y >>> 3) ^ (z << 4)) ^ (sum ^ y);
      mix += keys[(index & 3) ^ e] ^ z;
      z = values[index] = (values[index] + mix) | 0;
    }
    y = values[0];
    let mix = (z >>> 5) ^ (y << 2);
    mix += ((y >>> 3) ^ (z << 4)) ^ (sum ^ y);
    mix += keys[(index & 3) ^ e] ^ z;
    z = values[last] = (values[last] + mix) | 0;
  }

  const encoded = btoa(fromWords(values)).replace(/[A-Za-z0-9+/]/g, (character) =>
    alphabet[standardAlphabet.indexOf(character)]
  );
  return `{SRBX1}${encoded}`;
}

async function sha1(value) {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// 教学区深澜 SRun 认证
export async function loginTeachingArea(signal) {
  const username = localStorage.getItem('cid');
  const password = localStorage.getItem('password');
  const config = await teachingConfig(signal);
  const callback = 'dr1003';

  const [captchaText, challengeText] = await Promise.all([
    teachingAreaFetch('/v2/srun_portal_captcha_image_info', {
      user_name: username,
      ip: config.ip,
    }, signal),
    teachingAreaFetch('/cgi-bin/get_challenge', {
      callback,
      username,
      ip: config.ip,
    }, signal),
  ]);
  const captcha = JSON.parse(captchaText);
  if (captcha.code === 0 && captcha.data === '1') {
    return {
      type: false,
      msg: '😥登录失败：教学区认证需要验证码，请打开认证页面完成登录',
    };
  }

  const challenge = parseTeachingAreaJsonp(challengeText);
  if (challenge.error !== 'ok' || !challenge.challenge) {
    throw new Error(challenge.error_msg || challenge.res || '无法获取教学区认证令牌');
  }

  const token = challenge.challenge;
  const ip = challenge.client_ip || config.ip;
  const hmd5 = hmacMd5(password, token);
  const info = encodeTeachingAreaInfo({
    username,
    password,
    ip,
    acid: config.acid,
    enc_ver: 'srun_bx1',
  }, token);
  const n = 200;
  const type = 1;
  const checksumSource = [
    username,
    hmd5,
    config.acid,
    ip,
    n,
    type,
    info,
  ].map((value) => `${token}${value}`).join('');

  const responseText = await teachingAreaFetch('/cgi-bin/srun_portal', {
    callback,
    action: 'login',
    username,
    password: `{MD5}${hmd5}`,
    os: 'Windows NT',
    name: 'Windows',
    nas_ip: config.nas,
    double_stack: 0,
    chksum: await sha1(checksumSource),
    info,
    ac_id: config.acid,
    ip,
    n,
    type,
    captchaId: '',
    captchaVal: '',
  }, signal);
  const response = parseTeachingAreaJsonp(responseText);
  if (response.error === 'ok') {
    return {
      type: true,
      msg: '登录成功😊',
    };
  }

  return {
    type: false,
    msg: `😥登录失败：${response.error_msg || response.res || response.error || '教学区认证失败'}`,
  };
}
