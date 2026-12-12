#!/usr/bin/env bash
# Restaurar um backup: ./restore.sh /opt/personal-agenda/backups/agenda-XXXX.sql.gz
set -euo pipefail
FILE="${1:?Uso: restore.sh <ficheiro.sql.gz>}"
cd /opt/personal-agenda
read -r -p "Isto substitui TODOS os dados atuais por $FILE. Continuar? (sim/não) " ok
[ "$ok" = "sim" ] || exit 1
gunzip -c "$FILE" | docker compose -f docker-compose.prod.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
echo "Restaurado."
