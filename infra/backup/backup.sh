#!/usr/bin/env bash
# Backup diário da BD → disco local + Oracle Object Storage (via rclone, API compatível com S3).
# Instalar na VM (ver docs/deploy.md › Backups):
#   crontab -e  →  30 3 * * * /opt/personal-agenda/infra/backup/backup.sh >> /var/log/agenda-backup.log 2>&1
set -euo pipefail

APP_DIR=/opt/personal-agenda
BACKUP_DIR="$APP_DIR/backups"
RETENTION_DAYS=30
RCLONE_REMOTE="${RCLONE_REMOTE:-oci:agenda-backups}"

cd "$APP_DIR"
mkdir -p "$BACKUP_DIR"

FILE="$BACKUP_DIR/agenda-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
# Usa as variáveis do próprio contentor (não é preciso ler o .env aqui)
docker compose -f docker-compose.prod.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' | gzip > "$FILE"
echo "$(date -Is) backup local: $FILE ($(du -h "$FILE" | cut -f1))"

if command -v rclone >/dev/null && rclone listremotes | grep -q "^${RCLONE_REMOTE%%:*}:"; then
  rclone copy "$FILE" "$RCLONE_REMOTE/"
  rclone delete "$RCLONE_REMOTE/" --min-age "${RETENTION_DAYS}d"
  echo "$(date -Is) enviado para $RCLONE_REMOTE"
else
  echo "$(date -Is) AVISO: rclone não configurado, backup só local"
fi

find "$BACKUP_DIR" -name 'agenda-*.sql.gz' -mtime +"$RETENTION_DAYS" -delete
