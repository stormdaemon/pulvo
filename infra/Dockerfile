# Image de production Pulvo — build SvelteKit (adapter-node) en deux étapes.
# La même image sert en local (docker-compose.yml à la racine) et sur le VPS
# (infra/docker-compose.prod.yml) : au démarrage, elle applique les migrations
# puis lance le serveur web Node sur le port 3000.

FROM node:24-alpine AS build
WORKDIR /app
COPY app/package.json app/package-lock.json ./
# `npm install` (et non `npm ci`) : le lock a été généré sous Windows et ignore
# les dépendances optionnelles natives spécifiques à Linux (@emnapi/*, argon2).
# npm install les résout pour la plateforme cible → image portable partout.
RUN npm install --no-audit --no-fund
COPY app/ ./
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
# Le serveur adapter-node est autonome (build/), plus les migrations et leur
# runner (drizzle-orm est en dépendance de prod, aucun outil dev requis).
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/scripts ./scripts
COPY infra/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 3000
USER node
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "build/index.js"]
