FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# The UI calls /api/v1 on its own address, which nginx forwards to the intent manager
RUN npm run build

FROM nginx:1.27-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
# Defaults for INTENT_MANAGER_URL, the intent manager that /api is forwarded to,
# and INSTORE_API_KEY, the API key nginx adds to each request (empty: none)
COPY --chmod=755 nginx/05-defaults.envsh /docker-entrypoint.d/05-defaults.envsh

# Lets the nginx entrypoint fill NGINX_LOCAL_RESOLVERS from the container's DNS servers
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1

EXPOSE 80
