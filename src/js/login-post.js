const urls = {
  wifi: 'https://drcom.szu.edu.cn/a70.htm', // SZU_WLAN
  nth: 'http://172.30.255.2/0.htm', // 校园网有线连接 || SZU_CTC&CMCC
}
const keys = {
  wifi: '123456',
  nth: '%B5%C7%A1%A1%C2%BC', // “登  录”的gbk转ascii编码
}

// 对象转键值对字符串
function serialize(obj) {
  const keyValues = [];
  for (const [key, value] of Object.entries(obj)) {
    keyValues.push(`${key}=${value}`);
  }
  return keyValues.join('&');
}

export function login(type) {
  // 创建 XMLHttpRequest 对象
  const request = new XMLHttpRequest();
  request.open('POST', urls[type], true);

  // 设置请求头
  request.setRequestHeader(
    'Content-type',
    'application/x-www-form-urlencoded'
  );

  // 请求体
  const postBody = serialize({
    DDDDD: localStorage.getItem('cid'),
    upass: localStorage.getItem('password'),
    '0MKKey': keys[type],
    // v6ip: '',
  });

  // 根据连接情况返回结果
  const result = new Promise((resolve, reject) => {
    request.onreadystatechange = () => {
      if (request.status !== 200) {
        setTimeout(() => {
          const msg = JSON.stringify({
            status: request.status,
            readyState: request.readyState,
          });
          resolve({
            type: false,
            msg: `连接异常，请检查网络连接情况（${msg}）`,
          });
        }, 3000);
        return;
      }

      if (request.readyState !== 4) {
        return;
      }

      const response = request.responseText;
      const msga = /msga='(.*)'/.exec(response);
      let msg = msga && msga[1];

      const isSucceedResult = response.includes('认证成功页') || response.includes('登录成功窗');
      const isInfoResult = response.includes('信息页') || response.includes('信息返回窗');

      if (isSucceedResult) {
        resolve({
          type: true,
          msg: '登录成功😊',
        });
        return;
      }

      if (isInfoResult) {
        if (!msg) {
          // nth的登录成功没有msg
          resolve({
            type: true,
            msg: '登录成功😊',
          });
          return;
        }

        // 错误情况简单翻译
        if (msg === 'ldap auth error') {
          msg = `账号或密码错误（${msg}）`;
        }
        if (msg === 'error hid') {
          msg = `登录行为异常，请过几分钟后再试（${msg}）`;
        }
        // 返回失败结果
        resolve({
          type: false,
          msg: `😥登录失败${msg ? '：' + msg : ''}`,
        });
      }
    }
  });
  // 发送请求
  request.send(postBody);

  return result;
}

// 宿舍区宽带升级后的登录
export function newLogin() {
  // 创建 XMLHttpRequest 对象
  const request = new XMLHttpRequest();

  // 学号、密码
  const cid = localStorage.getItem('cid');
  const password = localStorage.getItem('password');

  // 构造url
  const query = serialize({
    callback: 'dr1003',
    login_method: 1,
    user_account: `%2C0%2C${cid}`,
    user_password: password,
    wlan_user_ip: '',
    wlan_user_ipv6: '',
    wlan_user_mac: '000000000000',
    wlan_ac_ip: '',
    wlan_ac_name: '',
    jsVersion: '4.1.3',
    terminal_type: 1,
    lang: 'zh-cn',
    v: 10353,
    lang: 'zh',
  });
  const url = `http://172.30.255.42:801/eportal/portal/login?${query}`;
  request.open('GET', url, true);

  // 根据连接情况返回结果
  const result = new Promise((resolve, reject) => {
    request.onreadystatechange = () => {
      if (request.status !== 200) {
        setTimeout(() => {
          resolve({
            type: false,
            msg: '连接失败，请检查网络连接情况',
          })
        }, 3000);
      }
      if (
        request.readyState === 4 &&
        request.status === 200
      ) {
        /**
         * 新版协议的返回格式:
         * dr1003({\"result\":1,\"msg\":\"Portal协议认证成功！\"});
         * dr1003({\"result\":0,\"msg\":\"账号不存在\",\"ret_code\":1});
         * dr1003({\"result\":0,\"msg\":\"IP: 172.30.237.57 已经在线！\",\"ret_code\":2});
         * 该请求为jsonp请求，这里dr1003来自于GET请求中的callback参数
         */

        // 切除前面的"dr1003("一共7个字符
        // 以及后面的");"两个字符，得到完整JSON字符串
        const responseText = request.responseText.substring(7, request.responseText.length - 2);

        // 尝试解析JSON
        let responseJson = {};
        try {
          responseJson = JSON.parse(responseText);
        } catch (e) {
          console.error(e);
          resolve({
            type: false,
            msg: `😥登录失败：${request.responseText}`
          });
        }

        // 成功
        const isSucceedResult = (responseJson.result === 1);
        if (isSucceedResult) {
          resolve({
            type: true,
            msg: '登录成功😊'
          });
        }

        // "IP已经在线"算作登录成功
        const isAlreadyOnline = (responseJson.ret_code === 2);
        if (isAlreadyOnline) {
          resolve({
            type: true,
            msg: `登录成功😊：${responseJson.msg}` // 顺便显示一下登录的IP
          });
        }

        // 失败
        let msg = responseJson.msg;
        // 错误情况简单翻译
        if (msg === 'ldap auth error') msg = `账号或密码错误（${msg}）`;
        if (msg === 'error hid') msg = `登录行为异常，请过几分钟后再试（${msg}）`;
        resolve({
          type: false,
          msg: `😥登录失败：${msg}`
        });
      }
    };
  });
  // 发送请求
  request.send();

  return result;
}


const teachingAreaBaseUrl = 'https://net.szu.edu.cn';

function teachingAreaFetch(path, params = {}) {
  const query = new URLSearchParams({
    ...params,
    _: Date.now(),
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  return fetch(`${teachingAreaBaseUrl}${path}?${query}`, {
    method: 'GET',
    cache: 'no-store',
    credentials: 'omit',
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.text();
    })
    .finally(() => clearTimeout(timer));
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
export async function loginTeachingArea() {
  try {
    const username = localStorage.getItem('cid');
    const password = localStorage.getItem('password');
    const pageText = await teachingAreaFetch('/srun_portal_pc', {
      ac_id: 1,
      theme: 'proyx',
    });
    const config = parseTeachingAreaConfig(pageText);
    const callback = 'dr1003';

    const [captchaText, challengeText] = await Promise.all([
      teachingAreaFetch('/v2/srun_portal_captcha_image_info', {
        user_name: username,
        ip: config.ip,
      }),
      teachingAreaFetch('/cgi-bin/get_challenge', {
        callback,
        username,
        ip: config.ip,
      }),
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
    });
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
  } catch (error) {
    return {
      type: false,
      msg: `😥登录失败：${error.name === 'AbortError' ? '教学区认证请求超时' : error.message}`,
    };
  }
}
