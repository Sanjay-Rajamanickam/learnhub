#!/bin/bash
dnf install -y nginx tar
systemctl enable --now nginx
 
useradd --no-create-home --shell /sbin/nologin node_exporter
cd /tmp
curl -sLO https://github.com/prometheus/node_exporter/releases/download/v1.8.2/node_exporter-1.8.2.linux-amd64.tar.gz
tar xzf node_exporter-1.8.2.linux-amd64.tar.gz
cp node_exporter-1.8.2.linux-amd64/node_exporter /usr/local/bin/
cat > /etc/systemd/system/node_exporter.service <<'EOF'
[Unit]
Description=Node Exporter
After=network.target
[Service]
User=node_exporter
ExecStart=/usr/local/bin/node_exporter
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now node_exporter
 
 # Deploy LearnHub site
echo "${site_b64}" | base64 -d > /tmp/site.tar.gz
rm -rf /usr/share/nginx/html/*
tar xzf /tmp/site.tar.gz -C /usr/share/nginx/html
chown -R nginx:nginx /usr/share/nginx/html
systemctl restart nginx