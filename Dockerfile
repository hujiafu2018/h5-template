# 基于官方的Node.js 20镜像作为基础镜像，先进行前端项目构建相关操作
FROM registry.cn-hangzhou.aliyuncs.com/tj_public/tanjiu-nginx:vstore

# 设置工作目录，可根据实际情况修改路径
WORKDIR /app

# 将当前目录下的所有文件（假设包含前端项目代码等）复制到镜像内的 /app 目录下
COPY . /app


# 将构建产物放到 pluto 子目录，对应 /pluto/ 访问路径
COPY ./dist /usr/share/nginx/html/pluto


# 设置时区相关配置，保持原有的设置不变
RUN cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && echo "Asia/Shanghai" > /etc/timezone
