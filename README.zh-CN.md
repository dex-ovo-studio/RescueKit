<p align="center"><img src="docs/rescuekit.svg" width="80" alt="RescueKit"></p>

# RescueKit

[English](README.md) · [独立部署](docs/deployment/README.md) · [品牌定制](docs/customization/README.md) · [安全报告](SECURITY.md)

面向公益组织、民间救援队和志愿者团队的官网、原生微信小程序及志愿申请管理工具。两端读取同一份公开配置。公众可以了解团队、查阅公告与活动、提交志愿意向，并用私人回执查询进度。

**整套项目 0.1.0-rc.1 预发布版** · [Apache License 2.0](LICENSE)

🍗 **给 D.E.X Studio 投喂鸡腿** · [前往爱发电](https://ifdian.net/a/dexstudio) · [扫码赞助](#sponsor)

[官网独立预发布包与验收记录](docs/website/rc.2.md) · [小程序独立预发布包与验收记录](docs/mini/README.md) · [下载小程序离线导览](https://github.com/dex-ovo-studio/RescueKit/releases/download/mini-v0.2.0-rc.14/RescueKit-Mini-0.2.0-rc.14-guide.html)

演示组织和数据均属虚构。官网演练示意图由 AI 生成，请勿输入真实个人信息。本项目不受理紧急求助，也不承担救援调度。

![桌面官网运行画面](docs/screenshots/website.jpg)

## 项目背景

官网和小程序的界面来自一套独立运营的志愿服务系统的早期源码。原组织的人员、素材、部署、接口和内部流程留在原工程。RescueKit 使用独立的数据服务与存储，原系统的用户和使用经历不计作新项目的采用数据。[来源说明](docs/ORIGINS.md) · [离线运行脱敏后的两份历史界面源码](examples/history/README.md)

## 适用场景

| 组件 | 已实现 | 独立使用 |
| --- | --- | --- |
| 官网 | 组织介绍、服务方向、公告、活动、联系方式、招募申请、回执查询 | 关闭申请和后台后可作为静态站点 |
| 小程序 | 轮播首页、介绍与详情、意向申请、个人中心 | 默认本机演示，无需连接服务 |
| 管理后台 | 密钥验证、列表筛选、分页、通过或不通过 | 在官网 `/#admin` 使用独立 API |
| 服务端 | Node HTTP、请求校验与限流、SQLite、回执摘要 | 无须原系统账号或专用服务 |

官网使用 React 19、TypeScript、Lucide 与 esbuild。微信端使用原生 JavaScript、WXML 和 WXSS。服务端使用 Node 内置 SQLite。示例界面语言为简体中文。

## 快速开始

使用预构建包可直接查看[发行包使用指南](docs/RELEASE.md)。从源码开始，请准备 Node.js 24.x，版本至少 24.14，以及 pnpm 11.25.0。机器有 npm 时可用 `npm install --global pnpm@11.25.0` 安装指定版本。在源码根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run demo
```

打开终端显示的本机地址。交互终端会显示本次演示的临时审核密钥。用虚构昵称和 `volunteer@example.org` 提交申请，保存回执。访问同一端口的 `/#admin` 完成审核，再到 `/#status` 用回执查询。按 Ctrl+C 结束演示，内存记录与密钥随进程失效。

需要保存本机记录时运行 `pnpm start`，访问[本机网页](http://127.0.0.1:4173)。默认数据库是 `.state/demo.sqlite`。未设置 `RESCUEKIT_ADMIN_KEY` 时审核接口关闭。端口、数据库、管理密钥及 HTTPS 设置见[部署指南](docs/deployment/README.md)。

## 部署与定制

- **官网**　修改[统一配置](configs/brand.json) 和 `configs/media` 下的素材，执行 `pnpm run build:web`。纯展示站关闭 `features.apply` 和 `features.admin`，站点根目录只托管 `dist/website/`。有申请功能时，在 HTTPS 反向代理后运行 Node 服务。
- **小程序**　运行 `node tools/build.mjs mini`，在微信开发者工具中导入 `dist/miniprogram/`。默认使用游客标识并开启域名检查。需要联机时填写自有 HTTPS 服务地址并登记合法域名。在独立打包副本使用自己的 AppID，严禁将 AppSecret 放在客户端。
- **共创项目**　可在官网页脚启用[致谢词和分期项目名单](docs/website/acknowledgments.md)。仅填写获准公开的署名。小程序不读取这份名单。
- **品牌**　在[定制指南](docs/customization/README.md)中查看名称、Logo、颜色、标语、联络方式、导航、模块开关、内容及 API 的字段说明。改动后重新构建。关闭栏目不会从构建包中删除配置数据，配置中只能放公开信息。

## 运行截图

<img src="docs/screenshots/mobile.jpg" width="29%" alt="移动端官网"> <img src="docs/screenshots/mini-home.jpg" width="31%" alt="本地运行的微信编译版首页"> <img src="docs/screenshots/mini-apply.jpg" width="31%" alt="本地运行的微信编译版申请页">

从左至右为手机宽度官网、小程序首页、小程序申请页。后两张来自官方 WCC、WCSC 编译产物及页面脚本在 [Chromium 本地测试环境](tests/wxml.mjs)中的运行画面。微信原生控件有模拟，尚未完成微信 IDE 模拟器及真机验收。

![使用虚构申请记录的管理后台](docs/screenshots/admin.jpg)

[官网申请表](docs/screenshots/application.jpg) · [验证与接口](docs/verification.md)

## 目录

| 路径 | 内容 |
| --- | --- |
| `apps/website/` | 官网、表单与审核后台 |
| `apps/miniprogram/` | 原生页面及本机、联机适配 |
| `server/` | HTTP 服务、SQLite 存储 |
| `configs/` | 公共配置与演示素材 |
| `tools/`、`tests/` | 构建、本地体验、检查及回归 |
| `docs/`、`.github/` | 使用说明、截图、发布说明、工作流和协作模板 |

## 维护、安全与许可

当前支持单审核密钥和单机 SQLite。没有实名核验、邮件发送、账号恢复、数据到期清理和高可用保障。小程序只有明确配置联机后才与官网共享申请。上线前需自行完成隐私、身份管理和运维评估。

请按[贡献指南](CONTRIBUTING.md)提交改进。涉及安全或隐私的问题请按[安全报告](SECURITY.md)私下反馈。另见[变更记录](CHANGELOG.md)和[发布说明](docs/RELEASE.md)。

RescueKit 采用 [Apache License 2.0](LICENSE)。分发时请遵守许可条件，保留 [NOTICE](NOTICE)、[第三方声明](THIRD_PARTY_NOTICES.txt)和适用的版权信息。详见[依赖清单](docs/dependencies.md)。

<a name="sponsor"></a>

<h2 align="center">🍗 给开发者加只鸡腿</h2>

<p align="center">
  如果 RescueKit 帮你省了时间，欢迎支持 D.E.X Studio 修复问题、测试新版本和完善文档。
</p>

<p align="center">
  <strong><a href="https://ifdian.net/a/dexstudio">爱发电投喂 · 5 元/月</a></strong>
</p>

<p align="center">
  <a href="https://ifdian.net/a/dexstudio"><img src="docs/drumstick.jpg" width="185" height="185" alt="给 D.E.X Studio 投喂鸡腿"></a>
  <a href="https://ifdian.net/a/dexstudio"><img src="docs/afdian.png" width="185" height="185" alt="扫码打开 D.E.X Studio 爱发电主页"></a>
</p>

<p align="center">
  <a href="docs/afdian.png">二维码原图</a>
  &nbsp; · &nbsp; <a href="docs/sponsor.md">赞助说明</a>
</p>

<p align="center"><sub>赞助由 D.E.X Studio 接收，仅用于开源软件维护，不涉及救援募捐。使用 RescueKit 无需赞助。</sub></p>
