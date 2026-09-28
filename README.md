# Company H5

Vue3 + Vite H5 项目，用于承接公司内不同业务模块的移动端页面。

## 目录约定

```text
src/
  modules/
    index.js
    hrm/
      pages/
        RosterEdit.vue
      routes.js
```

后续新增业务时，按模块放在 `src/modules/<module-name>` 下，并在 `src/modules/index.js` 里汇总模块路由。

## H5 适配约定

- 以 750px 作为标准设计稿宽度，源码里的字体、间距、宽高直接按设计稿写 `px`。
- 构建时通过 `postcss-px-to-viewport-8-plugin` 自动把 `px` 转成 `vw`，不同手机宽度按 750 基准等比缩放。
- 样式写在业务组件里，推荐使用 `<style scoped lang="scss">`；`src/styles/global.css` 只放 reset 和基础全局样式。
- 新模块不要按具体机型写样式分支，也不要手写 `vw`；直接写设计稿上的 `px`。

## 命令

```bash
npm install
npm run dev
npm run build
```

## 当前页面

- `/pluto/#/hrm/roster/edit`：花名册信息编辑页
- `/pluto/#/hrm/offer`：Offer 页面

## 访问与部署

- 项目基础路径为 `/pluto/`，本地开发访问 `http://localhost:5173/pluto/`。
- 生产环境访问 `https://xxxx.com/pluto/`，Hash 路由位于 `#` 后。
- 执行 `npm run build` 后，将 `dist` 内的文件部署到站点根目录的 `pluto` 子目录；Dockerfile 已使用 `/usr/share/nginx/html/pluto`。
- Web 服务器需将 `/pluto` 重定向到 `/pluto/`（Nginx 默认静态目录服务会自动处理），并提供该目录下的静态文件。
- API 请求继续使用 `/api` 前缀，由服务端配置对应代理。
