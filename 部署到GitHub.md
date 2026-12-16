# 部署到 GitHub 并上线

目标是得到一个可以发给老师、也可以手机扫二维码打开的公网地址：

```
https://<你的用户名>.github.io/<仓库名>/
```

整个过程不需要买服务器，也不需要域名。下面两条路选一条即可。

---

## 方案 A：GitHub Desktop（推荐，不碰命令行）

### 1. 注册与安装

1. 打开 <https://github.com> 注册账号（用户名只能是英文字母、数字、连字符）
2. 下载 <https://desktop.github.com>，安装 GitHub Desktop
3. 打开后点 **Sign in to GitHub.com**，用刚注册的账号登录

### 2. 把本地文件夹变成仓库

1. 菜单 **File → Add local repository…**
2. 选择 `chinglish-checker` 这个文件夹
3. 它会提示「这不是一个 Git 仓库，是否创建一个？」→ 点 **create a repository**
4. Name 保持 `chinglish-checker`，Description 随便写，**Initialize 那几项都不要勾**（不要生成 README，否则会和已有的冲突）
5. 点 **Create repository**

### 3. 提交并发布

1. 左侧会列出所有文件，底部 **Summary** 里写 `init: 中式英语体检器`
2. 点 **Commit to main**
3. 顶部点 **Publish repository**
4. ⚠️ **把 Keep this code private 的勾去掉**——私有仓库的 Pages 需要付费账号，公开仓库免费
5. 点 **Publish repository**

### 4. 开启 Pages

1. 浏览器打开 `https://github.com/<你的用户名>/chinglish-checker`
2. 上方 **Settings** → 左侧 **Pages**
3. **Source** 选 `Deploy from a branch`
4. **Branch** 选 `main`，右侧目录选 `/ (root)`，点 **Save**
5. 等 1–2 分钟刷新页面，顶部会出现
   `Your site is live at https://<用户名>.github.io/chinglish-checker/`

---

## 方案 B：命令行

### 1. 安装 Git

下载 <https://git-scm.com/download/win>，一路默认安装。

装完**关掉并重新打开** PowerShell，输入 `git --version` 能显示版本号就成功了。

### 2. 第一次使用需要配置身份

```powershell
git config --global user.name  "你的名字"
git config --global user.email "你的GitHub注册邮箱"
```

### 3. 在项目目录里执行

先在 GitHub 网页上新建一个空仓库（**不要**勾选 Add a README / .gitignore / license），名字取 `chinglish-checker`，然后：

```powershell
cd C:\Users\你的用户名\Documents\chinglish-checker

git init
git add .
git commit -m "init: 中式英语体检器"
git branch -M main
git remote add origin https://github.com/<你的用户名>/chinglish-checker.git
git push -u origin main
```

第一次 `git push` 会弹窗要求登录，用浏览器授权即可。

### 4. 开启 Pages

同方案 A 的第 4 步。

---

## 上线后验收清单

在手机上打开一次，确认这几件事：

- [ ] 页面能正常显示中文，没有乱码
- [ ] 点「填入示例」能出报告
- [ ] 报告里的高亮和卡片配色正常
- [ ] 点高亮的词能跳到对应说明
- [ ] 「复制报告」能用（手机上如果剪贴板受限，是浏览器权限问题，不影响演示）
- [ ] 手机竖屏时是单列布局，不需要左右滑动

---

## 常见问题

**打开是 404**
刚点完 Save 需要等 1–2 分钟。如果超过 5 分钟还是 404，检查文件名是不是正好叫 `index.html`（全小写），并且就在仓库根目录，不在任何子文件夹里。

**页面能打开但没有样式**
`styles.css` 没传上去，或者文件名大小写和 HTML 里写的不一致。GitHub Pages 区分大小写，本地 Windows 不区分——这是最容易踩的坑。

**中文变成乱码**
所有文件都必须存为 **UTF-8**。用 VS Code 打开，右下角能看到编码，点一下可以改。

**仓库名用了中文**
可以，但网址会变成一串百分号编码，很难看也很难分享。建议用英文。

**改了代码但线上没变**
需要重新 commit + push。Pages 会自动重新构建，等一两分钟。

**要不要传 `_shot.html` 之类的临时文件**
不要。本项目的 `.gitignore` 已经把这些排除掉了。提交前用 `git status` 确认一下清单。

---

## 关于「小程序」这个词

如果老师说的「小程序」是指**微信小程序**，那需要额外的东西：企业或个人主体的账号注册、AppID、以及上线前的审核。对课程作业来说成本偏高。

本项目是**网页应用**，手机上用浏览器打开，体验和小程序几乎一样，而且：

- 不需要审核，改完 push 就生效
- 不需要注册主体
- 同一个链接，电脑和手机都能用
- 源码公开在 GitHub 上，老师可以直接看实现

如果确实需要微信小程序的壳，可以后续用 `web-view` 组件套一层这个网页——但那是另一个工作量了。
