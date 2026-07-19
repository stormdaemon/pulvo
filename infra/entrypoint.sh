#!/bin/sh
# Entrypoint du conteneur app Pulvo : applique les migrations (attend que la
# base soit prête), puis exécute la commande passée (par défaut le serveur web).
set -e

echo "[pulvo] Application des migrations…"
node scripts/migrate.mjs

echo "[pulvo] Démarrage du serveur web sur le port ${PORT:-3000}…"
exec "$@"
