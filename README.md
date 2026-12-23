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
- 一键并行尝试 Wi-Fi、宿舍区和教学区认证，成功后显示认证区域
- 自动记忆用户卡号信息，本地缓存，无需反复填写
- 简洁的 UI 界面（和没什么必要的动效）

<br />

## 2.0.1 更新

- 移除区域下拉菜单，点击“登录”即可并行认证。
- 修复 Wi-Fi 和宿舍区密码包含 `+`、`&`、`#` 等字符时可能登录失败的问题。
- 修复粘贴后仍使用旧卡号、按方向键误触发保存、空白卡号可保存的问题。
- 登录失败时显示认证错误。修改输入或超时会取消当前请求，避免旧结果覆盖新状态。

## 登录原理

- 点击“登录”或“重试”会同时尝试 Wi-Fi、宿舍区和教学区认证。只要有一个区域成功，就显示该区域并取消其余请求。全部失败或等待满 8 秒后显示错误。
- 并行认证可能向多个认证接口发送登录信息，取消请求无法撤回已经发出的数据。宿舍区接口使用 HTTP。
- 弹窗显示最先返回成功的认证区域，无法据此确定设备的物理位置。

| 网络区域 | 认证方式 | 认证地址 |
| --- | --- | --- |
| Wi-Fi | DrCOM，POST | `https://drcom.szu.edu.cn/a70.htm` |
| 宿舍区 | ePortal，GET | `http://172.30.255.42:801/` |
| 教学区 | SRun，多个 GET 请求 | `https://net.szu.edu.cn/` |

插件仍使用 `localStorage` 在本地保存卡号和密码。

## 安装方式

从 [GitHub Release 2.0.1](https://github.com/ljj13/SZU-Network-Connecter-Plus/releases/tag/v2.0.1) 下载 **Source code (zip)** 并解压。已安装早期 2.0.1 的用户需重新下载并加载，版本号保持不变。

### Chrome / Edge 浏览器

打开 `chrome://extensions/` 或 `edge://extensions/`，开启开发者模式，点击“加载已解压的扩展程序”，选择包含 `manifest.json` 的目录。已通过解压目录安装的用户可更新原目录中的文件并点击“重新加载”。

### Firefox 浏览器

打开 `about:debugging#/runtime/this-firefox`，选择“临时载入附加组件”，选中解压目录中的 `manifest.json`。浏览器重启后需重新载入。

## 使用方式

1. 首次使用时点击“去填写”，输入**卡号**（不是学号）和密码，点击保存。修改卡号或密码后需重新保存。
2. 点击“登录”。成功后，弹窗会显示最先认证成功的区域，例如“教学区 · 登录成功😊”。
3. 登录失败时按弹窗提示检查网络和账号，再点击重试。教学区要求验证码时，请前往[教学区认证页面](https://net.szu.edu.cn/)完成登录。

## 许可协议

[MIT](./LICENSE)

<br />

## 其他

> - [隐私权政策](./privacy-policy.md)（为了上架 Chrome 商店而随便起了一份）

<br />
