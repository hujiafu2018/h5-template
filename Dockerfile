# ==========================
# Stage 1: Build
# ==========================
FROM tanjiu-registry-vpc.cn-hangzhou.cr.aliyuncs.com/dev_tj/node:20 AS builder

WORKDIR /app
ENV UV_USE_IO_URING=0

# 先复制依赖文件，提高缓存命中率
COPY package*.json ./

# 如果是 pnpm 或 yarn，请改成对应命令
# RUN npm install  --registry=https://mirrors.cloud.tencent.com/npm/ 
RUN npm install   --registry=https://registry.npmmirror.com 
# 复制源码
COPY . .

# 构建
RUN npm run build


# ==========================
# Stage 2: Nginx
# ==========================
FROM tanjiu-registry.cn-hangzhou.cr.aliyuncs.com/tj_public/tanjiu-nginx:new



# 拷贝构建产物
COPY --from=builder /app/dist/ /usr/share/nginx/html/pluto



# RUN cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && echo "Asia/Shanghai" > /etc/timezone