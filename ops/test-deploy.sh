#!/usr/bin/env bash
# Exercise ops/install-web.sh against disposable local files. No network or real services.
set -euo pipefail

script_dir=$(cd "$(dirname "$0")" && pwd)
installer="$script_dir/install-web.sh"
archive=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
tmp=$(cd "$(mktemp -d /tmp/kiln-deploy-rehearsal.XXXXXXXX)" && pwd -P)
trap 'rm -rf "$tmp"' EXIT

digest=$(shasum -a 256 "$archive" | awk '{print $1}')
id=$(tar -xOzf "$archive" ./dist/manifest.json 2>/dev/null || tar -xOzf "$archive" dist/manifest.json)
id=$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).buildId)' "$id")

# Portable shims for macOS
sha256sum() {
  if [[ "${1:-}" == "-c" ]]; then
    shasum -a 256 -c -
  else
    shasum -a 256 "$@"
  fi
}
flock() { :; }
df() {
  if [[ "${SCENARIO:-}" == "backup-failure" && "${1:-}" == "-Pk" ]]; then
    printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\n'
    printf '/dev/disk1 1000000 999000 1000 99%% /\n'
    return 0
  fi
  command df "$@"
}
curl() {
  local dest="" url=""
  local args=("$@")
  local i=0
  while (( i < ${#args[@]} )); do
    if [[ "${args[$i]}" == "-o" ]]; then
      dest="${args[$((i+1))]}"
      i=$((i+2))
    else
      url="${args[$i]}"
      i=$((i+1))
    fi
  done

  if [[ "${SCENARIO:-}" == "bad-http" ]]; then
    echo 503
    return 0
  fi

  if [[ "${SCENARIO:-}" == "https-redirect" && "$url" == http://* ]]; then
    echo 301
    return 0
  fi

  case "$url" in
    */zh/) cp "$KILN_SITE_ROOT/zh/index.html" "$dest" ;;
    */zh/index.html) cp "$KILN_SITE_ROOT/zh/index.html" "$dest" ;;
    */zh/docs.html) cp "$KILN_SITE_ROOT/zh/docs.html" "$dest" ;;
    */) cp "$KILN_SITE_ROOT/index.html" "$dest" ;;
    */docs.html) cp "$KILN_SITE_ROOT/docs.html" "$dest" ;;
    */THIRD_PARTY_NOTICES.md) cp "$KILN_SITE_ROOT/THIRD_PARTY_NOTICES.md" "$dest" ;;
    */docs/templates/dashboard.html) cp "$KILN_SITE_ROOT/docs/templates/dashboard.html" "$dest" ;;
    */types/kiln-ui.d.ts) cp "$KILN_SITE_ROOT/types/kiln-ui.d.ts" "$dest" ;;
    */dist/manifest.json) cp "$KILN_SITE_ROOT/dist/manifest.json" "$dest" ;;
    */dist/js/kiln-ui.min.js) cp "$KILN_SITE_ROOT/dist/js/kiln-ui.min.js" "$dest" ;;
    */cli.tgz) cp "$KILN_SITE_ROOT/cli.tgz" "$dest" ;;
    */cli.sha256) cp "$KILN_SITE_ROOT/cli.sha256" "$dest" ;;
    *) echo 404; return 0 ;;
  esac
  echo 200
}

export -f sha256sum flock df curl

for scenario in success https-redirect backup-failure bad-http; do
  export SCENARIO=$scenario
  site_root="$tmp/$scenario/site"
  backup_root="$tmp/$scenario/backups"
  nginx_conf="$tmp/$scenario/nginx.conf"
  mkdir -p "$site_root/.well-known/acme-challenge" "$backup_root"

  echo "old-index" > "$site_root/index.html"
  echo "old-stale" > "$site_root/stale.txt"
  echo "keep-user-ini" > "$site_root/.user.ini"
  echo "keep-htaccess" > "$site_root/.htaccess"
  echo "keep-404" > "$site_root/404.html"
  echo "keep-acme" > "$site_root/.well-known/acme-challenge/token"

  if [[ "$scenario" == "https-redirect" ]]; then
    printf 'server {\n  listen 80;\n  listen 443 ssl;\n}\n' > "$nginx_conf"
  else
    printf 'server {\n  listen 80;\n}\n' > "$nginx_conf"
  fi

  export KILN_SITE_ROOT="$site_root"
  export KILN_BACKUP_ROOT="$backup_root"
  export KILN_NGINX_CONF="$nginx_conf"

  rc=0
  bash "$installer" example.invalid publish "$archive" "$digest" "$id" || rc=$?

  # Preserved Baota files must always stay untouched.
  grep -qx "keep-user-ini" "$site_root/.user.ini"
  grep -qx "keep-htaccess" "$site_root/.htaccess"
  grep -qx "keep-404" "$site_root/404.html"
  grep -qx "keep-acme" "$site_root/.well-known/acme-challenge/token"

  if [[ "$scenario" == "success" || "$scenario" == "https-redirect" ]]; then
    [[ "$rc" -eq 0 ]]
    grep -Fq "Kiln UI" "$site_root/index.html"
    grep -Eq "\"buildId\"[[:space:]]*:[[:space:]]*\"$id\"" "$site_root/dist/manifest.json"
    test -s "$site_root/cli.tgz"
    test -s "$site_root/cli.sha256"
    [[ ! -e "$site_root/stale.txt" ]]
    test -s "$site_root/docs/templates/dashboard.html"
    test -s "$site_root/types/kiln-ui.d.ts"
    [[ ! -e "$site_root/docs/examples" ]]
    grep -qx "old-index" "$backup_root"/web-*/old/index.html
    grep -qx "old-stale" "$backup_root"/web-*/old/stale.txt
  elif [[ "$scenario" == "backup-failure" ]]; then
    [[ "$rc" -ne 0 ]]
    grep -qx "old-index" "$site_root/index.html"
    grep -qx "old-stale" "$site_root/stale.txt"
  else
    [[ "$rc" -ne 0 ]]
    grep -qx "old-index" "$site_root/index.html"
    grep -qx "old-stale" "$site_root/stale.txt"
    grep -Fq "Kiln UI" "$backup_root"/web-*/failed/index.html
  fi

  echo "PASS $scenario"
done
