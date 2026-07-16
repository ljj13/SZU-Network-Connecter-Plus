<div align="center">
  <img src="https://static.ceynri.cn/W5ojBY1p8MmOG7X.png" alt="logo"/>
  <h1>深大校园网络一键登录认证 - 浏览器插件</h1>
</div>

针对深圳大学校园网有线连接与 WIFI 连接复杂的登录认证方式，给出一键快速登录认证解决方案的浏览器扩展插件。支持 Chrome/Firefox 浏览器。

> 原作者（[@ceynri](https://github.com/ceynri)）已经毕业，原项目地址[szu-network-connecter](https://github.com/ceynri/szu-network-connecter)，我在原作者的基础上添加了教学区的校园网一键登录。
>

<br />

## 基本特性

- 一键登录校园网络，无需安装糟糕的 Drcom 或打开难记的登录网页
- 无需选择 WIFI 连接模式/有线连接模式
- 自动记忆用户卡号信息，本地缓存，无需反复填写
- 简洁的 UI 界面（和没什么必要的动效）

<br />

## 登录原理

- 宿舍区有线连接对应的登录网页网址为 `http://172.30.255.42:801/`
- 教学区有线连接对应的登录网页网址为`https://net.szu.edu.cn/`
- 不同网络区域使用不同认证协议：现有 Wi-Fi Drcom 认证使用 POST 请求，新版宿舍区 ePortal 和教学区 SRun 认证使用多个 GET 请求
- 插件只需帮忙记忆用户的卡号与密码（使用 `localStorage`），模拟请求并处理返回结果即可

<br />

## 安装方式

### Chrome / Edge 浏览器

#### 方法

在 Release 中下载 crx 文件，拖拽到扩展管理页面后会自动安装。

> Chrome/Edge 可能因非商店扩展策略阻止直接安装 CRX。此时请打开扩展管理页面、开启开发者模式，选择“加载已解压的扩展程序”，并选择解压后的扩展目录。

### Firefox 浏览器

在 Release 中下载 xpi 文件，拖拽到扩展管理页面或选择从文件安装选项即可。

> 文件名带 `-unsigned` 的 XPI 未经过 Mozilla 签名，普通 Firefox 正式版可能拒绝直接安装；可通过 `about:debugging` 临时加载，或先提交 Mozilla 签名。

<br />

## 使用方式

1. 点击“去填写”，输入你的**卡号**（不是学号）和密码并点击保存按钮

   ![launch screen.png](https://cdn.jsdelivr.net/gh/ceynri/assets@main/images/16410912719601641091271957.png)

   ![input.jpg](https://cdn.jsdelivr.net/gh/ceynri/assets@main/images/16410912931241641091293106.png)

2. 保存成功后，点击登录即可

   ![login.jpg](https://cdn.jsdelivr.net/gh/ceynri/assets@main/images/16410913069971641091306996.png)

   ![logined.jpg](https://cdn.jsdelivr.net/gh/ceynri/assets@main/images/16410913198411641091319837.png)

3. 如果出现报错或登录超时，请先检查个人信息、网络等设置是否有问题。如无法解决可以提 issue 并提供相关行为与环境信息

   ![error.jpg](https://cdn.jsdelivr.net/gh/ceynri/assets@main/images/16410913318281641091331823.png)

<br />

## 许可协议

[MIT](./LICENSE)

<br />

## 其他

> - [隐私权政策](./privacy-policy.md)（为了上架 Chrome 商店而随便起了一份）

<br />
