FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production ONNXRUNTIME_NODE_INSTALL=skip EMBEDDING_MODE=tfidf PORT=3001
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY --chown=node:node server/src ./src
USER node
EXPOSE 3001
CMD ["node","src/index.js"]
