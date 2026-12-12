#!/usr/bin/env bash
# Preparação única da VM Oracle (Ubuntu, Ampere ARM). Correr como utilizador com sudo:
#   curl -fsSL https://raw.githubusercontent.com/<owner>/<repo>/main/infra/vm-setup.sh | bash
# ou copiar o ficheiro para a VM e correr: bash vm-setup.sh
set -euo pipefail

echo "==> Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "==> Firewall da VM (as imagens Ubuntu da Oracle bloqueiam 80/443 no iptables)"
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p udp --dport 443 -j ACCEPT
sudo apt-get install -y iptables-persistent netfilter-persistent >/dev/null
sudo netfilter-persistent save

echo "==> rclone (backups para Object Storage)"
command -v rclone >/dev/null || curl -fsSL https://rclone.org/install.sh | sudo bash

echo "==> Pasta da aplicação"
sudo mkdir -p /opt/personal-agenda/backups
sudo chown -R "$USER":"$USER" /opt/personal-agenda

cat <<'MSG'

Feito. Falta (ver docs/deploy.md):
  1. Abrir 80 e 443 (TCP) na Security List / NSG da VCN na consola da Oracle.
  2. Criar /opt/personal-agenda/.env a partir de .env.example.
  3. Fazer logout/login para o grupo docker ter efeito.
  4. Configurar o rclone ("rclone config", remote "oci") e o cron do backup.
MSG
