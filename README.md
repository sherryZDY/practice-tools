# 练习工具 GitHub Pages 部署包

本仓库包含两个源码工具：

- `hechang/app`：合唱小助手
- `erhu/app`：二胡小助手

`.github/workflows/deploy.yml` 会自动安装依赖、构建两个 Vite 应用，并发布到 GitHub Pages。

## 建议仓库名

把 GitHub 仓库命名为：`practice-tools`

最终地址：

- 总入口：`https://你的用户名.github.io/practice-tools/`
- 合唱小助手：`https://你的用户名.github.io/practice-tools/hechang/`
- 二胡小助手：`https://你的用户名.github.io/practice-tools/erhu/`

> 不要把仓库命名为 `你的用户名.github.io`，除非你知道自己在做用户主页。

## 本地预览

```bash
cd hechang/app
npm ci
npm run dev

cd erhu/app
npm ci
npm run dev
```

## 发布更新

改完 `hechang/app` 或 `erhu/app` 里的源码后，push 到 main/master，GitHub Actions 会自动构建发布。

如果二胡要打成单文件版，可设置 `SINGLE_FILE=1` 再 build；本部署流程使用普通多文件模式，便于 GitHub Pages 缓存。
