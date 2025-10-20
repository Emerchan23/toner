# Use Node.js 18 Alpine como base
FROM node:18-alpine AS base

# Instalar dependências necessárias
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Instalar dependências
FROM base AS deps
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable pnpm && pnpm i --frozen-lockfile

# Build da aplicação
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Gerar secret key automaticamente
RUN echo "NEXTAUTH_SECRET=$(openssl rand -base64 32)" > .env.production

# Build da aplicação Next.js
RUN corepack enable pnpm && pnpm run build

# Imagem de produção
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Criar usuário não-root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copiar arquivos necessários
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/.env.production ./.env.local

# Criar diretório para o banco de dados (será mapeado como volume)
RUN mkdir -p /app/database && chmod 777 /app/database

# Usar root para evitar problemas de permissão com volumes externos
USER root

EXPOSE 4120

ENV PORT=4120
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]