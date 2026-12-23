<div align="center">
  <img src="https://static.ceynri.cn/W5ojBY1p8MmOG7X.png" alt="logo"/>
  <h1>深大校园网络一键登录认证 - 浏览器插件</h1>
</div>

适用于深圳大学 Wi-Fi、宿舍区有线网络和教学区有线网络的浏览器扩展，支持 Chrome、Edge 和 Firefox。

> 原作者（[@ceynri](https://github.com/ceynri)）已经毕业，原项目地址[szu-network-connecter](https://github.com/ceynri/szu-network-connecter)，我在原作者的基础上添加了教学区的校园网一键登录。
>

<br />

## 基本特性

- 一键登录校园网络，无需安装糟糕的 Drcom 或打开难记的登录网页
- 默认自动登录，成功后显示认证区域，也可手动选择 Wi-Fi、宿舍区或教学区
- 自动记忆用户卡号信息，本地缓存，无需反复填写
- 简洁的 UI 界面（和没什么必要的动效）

<br />

## 当前更新

- 恢复并行认证。即使多个认证页面同时可访问，也无需先选择区域。
- 修复 Wi-Fi 和宿舍区密码包含 `+`、`&`、`#` 等字符时可能登录失败的问题。
- 修复粘贴后仍使用旧卡号、按方向键误触发保存、空白卡号可保存的问题。
- 登录失败时显示所选区域的错误。切换区域、修改输入或超时会取消当前请求，避免旧结果覆盖新状态。

## 登录原理

- 自动模式下，点击“登录”或“重试”会同时尝试 Wi-Fi、宿舍区和教学区认证。只要有一个区域成功，就显示该区域并取消其余请求。全部失败或等待满 8 秒后显示错误。
- 自动模式可能向多个认证接口发送登录信息，取消请求无法撤回已经发出的数据。宿舍区接口使用 HTTP。只想向某个区域提交登录信息时，请在登录前手动选择该区域。
- 弹窗显示最先返回成功的认证区域，无法据此确定设备的物理位置。

| 网络区域 | 认证方式 | 认证地址 |
| --- | --- | --- |
| Wi-Fi | DrCOM，POST | `https://drcom.szu.edu.cn/a70.htm` |
| 宿舍区 | ePortal，GET | `http://172.30.255.42:801/` |
| 教学区 | SRun，多个 GET 请求 | `https://net.szu.edu.cn/` |

插件仍使用 `localStorage` 在本地保存卡号和密码。

## 安装方式

从 [GitHub Releases](https://github.com/ljj13/SZU-Network-Connecter-Plus/releases/latest) 下载对应浏览器的安装包，可使用同版本的 `SHA256SUMS.txt` 校验文件。

### Chrome / Edge 浏览器

下载 `szu-network-connecter-2.0.1.zip` 并解压。打开 `chrome://extensions/` 或 `edge://extensions/`，开启开发者模式，点击“加载已解压的扩展程序”，选择包含 `manifest.json` 的目录。

如果之前使用的是解压目录，请在原目录更新文件并点击扩展的“重新加载”。从旧版 CRX 切换到解压目录加载时，浏览器可能将它视为新扩展，需要重新填写账号。

### Firefox 浏览器

下载 `szu-network-connecter-2.0.1-unsigned.xpi`。此包未经 Mozilla 签名，Firefox 正式版可能拒绝直接安装。可打开 `about:debugging#/runtime/this-firefox`，选择“临时载入附加组件”，选中该文件。临时载入的扩展会在浏览器重启后移除。

## 使用方式

1. 首次使用时点击“去填写”，输入**卡号**（不是学号）和密码，点击保存。修改卡号或密码后需重新保存。
2. 保持“自动登录”并点击“登录”，成功后查看顶部显示的区域（例如“自动 · 教学区”）。也可以先选择一个区域再登录。
3. 登录失败时按弹窗提示检查网络、区域和账号，再点击重试。教学区要求验证码时，请前往[教学区认证页面](https://net.szu.edu.cn/)完成登录。

## 许可协议

[MIT](./LICENSE)

<br />

## 其他

> - [隐私权政策](./privacy-policy.md)（为了上架 Chrome 商店而随便起了一份）

<br />
