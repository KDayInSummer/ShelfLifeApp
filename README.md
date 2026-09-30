# ShelfLifeApp 保质期

一个简单的保质期管理 APP（基于 uni-app + Vue 3 + Vite），无需登录，打开即可使用。数据全部保存在设备本地，不联网。

## 功能

- **物品记录**：添加/编辑/删除物品，录入物品名称、生产日期、保质期、保质期至、分类。
- **生产日期、保质期、保质期至均为非必填**：可只填名称。
- **保质期**：数值输入框 + 单位（年/月/日），数值与单位默认均为空。
- **保质期至自动计算**：填写生产日期 + 保质期后自动计算保质期至，也可手动选择。
- **分类管理**：独立分类页面，可新建/编辑/删除分类；删除分类后其下物品自动归为未分类。
- **智能排序**：默认按过期日期从近到远排序（最快过期在前），未设置过期日期的排最后。
- **筛选**：
  - 按物品名称搜索；
  - 按分类筛选（含「未分类」）；
  - 按保质期至的「年 / 月 / 日」筛选（可单独或组合）。
- **概览统计**：实时显示当前筛选结果的总件数、已过期件数、7 天内到期件数。
- **分页**：列表每页 10 条，超过一页自动显示分页器，支持上一页/下一页及直接跳转页码。

## 技术栈

- uni-app（Vue 3）+ Vite
- 本地存储（`uni.setStorageSync` / `uni.getStorageSync`）

## 目录结构

```
src/
├── main.js
├── App.vue
├── manifest.json
├── pages.json
├── pages/
│   ├── index/           # 物品列表页
│   └── categories/      # 分类管理页
├── services/
│   └── localDataService.js   # 本地数据服务
├── static/
│   └── logo.png         # App 图标源图（1024×1024）
└── utils/
    └── date.js          # 日期工具
unpackage/res/icons/     # 各尺寸 App 图标（打包用，由源图生成）
```

## 运行

```bash
npm install

# H5 预览
npm run dev:h5

# 微信小程序
npm run dev:mp-weixin
```

## 打包发布（App / APK）

推荐使用 HBuilderX 云打包：

1. 用 HBuilderX 导入本项目目录。
2. 打开 `src/manifest.json`（可视化界面）：
   - 点击「应用标识（AppID）」右侧「重新获取」，登录 DCloud 账号生成正式 AppID；
   - 在「App图标配置」中确认/上传 `src/static/logo.png`（1024×1024）生成各尺寸图标；
   - 确认应用名称、版本号（versionName/versionCode）。
3. 菜单「发行」→「原生 App-云打包」→ 勾选 Android。
4. 证书选择：首次可用「云证书」测试；正式发布请用「自有证书」并长期保存 keystore（含 alias、storePassword、keyPassword）。
5. 提交打包，完成后下载 APK 安装测试。

> 命令行打包：`npm run build:app`（`uni build -p app`）。当前 uni-app 版本对 Node 版本较敏感，如遇编译兼容问题，优先使用 HBuilderX 云打包。
