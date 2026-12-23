# 深大校园网一键登录

适用于深圳大学 Wi-Fi、宿舍区有线网络和教学区有线网络的第三方浏览器扩展，支持 Chrome、Edge 和 Firefox。

[下载 2.1.0 源码包](https://github.com/ljj13/SZU-Network-Connecter-Plus/archive/refs/tags/v2.1.0.zip) · [查看发布说明](https://github.com/ljj13/SZU-Network-Connecter-Plus/releases/tag/v2.1.0)

<img src="./docs/popup.png" width="400" alt="深大校园网 2.1.0 登录弹窗，右上角是汇元楼，左侧为卡号和密码，右侧为一键登录按钮" />

## 2.1.0 更新

- 采用荔枝红配色与汇元楼线稿，保留 400 × 200 像素的弹窗尺寸。
- 首次使用直接填写卡号和密码。保存、一键登录、登录中、已登录和重试共用同一个按钮位置。
- 保留三种网络并行认证。登录成功后，按钮变绿，底部显示最先认证成功的区域。登录失败时可直接重试。

## 安装与升级

下载并解压 [2.1.0 的 ZIP 文件](https://github.com/ljj13/SZU-Network-Connecter-Plus/releases/tag/v2.1.0)，找到包含 `manifest.json` 的目录。无需编译。

### Chrome 和 Edge

1. 打开 `chrome://extensions/` 或 `edge://extensions/`，开启开发者模式。
2. 点击“加载已解压的扩展程序”，选择上述目录。

从旧版升级时，建议将新版文件更新到原来的扩展目录，再点击扩展管理页的“重新加载”。2.1.0 沿用原有的本地保存方式。

### Firefox

打开 `about:debugging#/runtime/this-firefox`，点击“临时载入附加组件”，选择解压目录中的 `manifest.json`。重启浏览器后需要重新载入。

## 使用方法

1. 点击浏览器工具栏中的扩展图标，输入**校园卡号**和密码，点击“保存”。请使用卡号，勿填学号。
2. 点击“一键登录”。下次打开弹窗时可以直接登录。修改卡号或密码后需要重新保存。
3. 登录失败时，按底部提示检查账号和网络，再点击“重试”。如果教学区要求验证码，请前往[教学区认证页面](https://net.szu.edu.cn/)完成登录。

## 认证方式

点击“一键登录”或“重试”时，扩展会同时尝试以下三种认证。任一区域成功后，扩展会取消其余请求。全部失败或等待满 8 秒后，弹窗会显示错误提示。

| 网络区域 | 认证方式 | 认证地址 |
| --- | --- | --- |
| Wi-Fi | DrCOM，POST | `https://drcom.szu.edu.cn/a70.htm` |
| 宿舍区 | ePortal，GET | `http://172.30.255.42:801/` |
| 教学区 | SRun，多个 GET 请求 | `https://net.szu.edu.cn/` |

卡号和密码保存在扩展的本地 `localStorage` 中。并行认证可能向多个接口发送登录信息，取消请求无法撤回已经发出的数据。宿舍区接口使用 HTTP。

## 项目来源

本项目基于 [@ceynri](https://github.com/ceynri) 的 [szu-network-connecter](https://github.com/ceynri/szu-network-connecter) 开发，新增了教学区认证。汇元楼插画改编自《深圳大学视觉识别系统手册》征求意见稿 A-7-02 的校园建筑辅助图形。

## 许可协议

[MIT](./LICENSE)
