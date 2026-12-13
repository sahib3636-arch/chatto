# ---- Chatto: WhatsApp-style account-free chat ----
FROM node:20-alpine

WORKDIR /app

# Install production dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy application code
COPY . .

# Hosts (Render, Fly, Railway, etc.) inject PORT at runtime
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
