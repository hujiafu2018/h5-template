# H5框架模板

Vue 3 + Vite + Vue Router H5 工程，采用 Ant Design Vue 4.x 全量引入及 Yarn 管理依赖。

## 目录约定

```text
src/
  config/          # 环境配置
  modules/         # 业务模块及路由汇总
    iam/           # 现有登录与岗位切换
    index.js
  router/          # Hash 路由及鉴权
  styles/          # 基础全局样式
  utils/           # 请求及 Venus 鉴权工具
  views/           # 首页、404 等基础页面
  App.vue
  main.js
```

后续新增业务按模块放在 `src/modules/<module-name>` 下，并在 `src/modules/index.js` 汇总路由。

## H5 适配约定

- 保留 750px 设计稿规范，业务样式直接使用设计稿上的 `px`，由 PostCSS 转换为 `vw`。
- 排除 `node_modules` 下第三方组件库样式的转换，Ant Design Vue 组件通过 `a-config-provider` 统一配置。
- `.no-vw` 选择器可显式保留 `px`。业务页面优先使用 `<style scoped lang="scss">`，全局样式保持精简。

## 开发命令

使用 Yarn Classic（1.22.22），从工程根目录执行：

```bash
yarn install
yarn dev
yarn build:test
yarn build
yarn preview
```

安装成功后保留生成的 `yarn.lock`，后续 CI 使用 `yarn install --frozen-lockfile`。不要与 npm 锁文件混用。

## 当前页面

- `/pluto/#/`：基础首页
- `/pluto/#/iam/venus/authByPhone`：手机验证码登录
- `/pluto/#/iam/venus/switchPosition`：岗位切换（需目标租户参数）
- 未匹配的路径进入 404 页面

暂沿用原有 IAM 页面、Venus 凭证存储键、请求和租户切换逻辑；开发环境及测试构建访问测试网关，生产构建访问生产网关。

## 访问与部署

- 基础路径仍为 `/pluto/`，开发入口 `http://localhost:5173/pluto/`。
- 构建产物位于根目录 `dist/`，Docker 部署目录为 `/usr/share/nginx/html/pluto`。
- Web 服务器需将 `/pluto` 重定向到 `/pluto/`，Hash 路由位于 `#` 后。
