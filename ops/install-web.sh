#!/usr/bin/env bash
# Run on the target host via deploy-web.sh (or locally via test-deploy.sh).
set -euo pipefail

site=$1
mode=$2
base=${KILN_SITE_ROOT:-/www/wwwroot/$site}
backup_root=${KILN_BACKUP_ROOT:-/www/backup/$site}
nginx_conf=${KILN_NGINX_CONF:-/www/server/panel/vhost/nginx/$site.conf}

[[ -d "$base" && ! -L "$base" ]] || { echo "Invalid site root: $base" >&2; exit 1; }
cd "$base"
[[ "$PWD" == "$(pwd -P)" ]] || { echo "Site root resolves unexpectedly: $base" >&2; exit 1; }

for cmd in tar sha256sum curl flock gzip cmp find; do
  command -v "$cmd" >/dev/null || { echo "Missing required command: $cmd" >&2; exit 1; }
done

if [[ $mode == check ]]; then
  if [[ -f dist/manifest.json ]]; then
    echo "Current manifest: $(cat dist/manifest.json)"
  else
    echo "Current site has no dist/manifest.json in $base"
  fi
  if [[ -d "$backup_root" ]]; then
    test -w "$backup_root" || { echo "Backup root not writable: $backup_root" >&2; exit 1; }
    echo "Backup root: $backup_root (ok)"
  else
    parent=$(dirname "$backup_root")
    test -d "$parent" && test -w "$parent" || { echo "Backup parent not writable: $parent" >&2; exit 1; }
    echo "Backup root: $backup_root (will create)"
  fi
  if [[ -f "$nginx_conf" ]] && grep -Eq 'listen[[:space:]]+443\b' "$nginx_conf"; then
    echo "HTTPS: enabled in $nginx_conf"
  else
    echo "HTTPS: not detected"
  fi
  df -h "$base"
  exit 0
fi

[[ $mode == publish ]] || { echo "Unknown mode: $mode" >&2; exit 2; }
archive=$3
digest=$4
id=$5

[[ "$id" =~ ^[a-f0-9]{16,64}$ && "$digest" =~ ^[a-f0-9]{64}$ ]] || {
  echo "Invalid id or digest" >&2
  exit 1
}

echo "$digest  $archive" | sha256sum -c -

umask 077
mkdir -p "$backup_root"
exec 9>"$backup_root/.deploy.lock"
flock -n 9 || { echo "Another deployment is active" >&2; exit 1; }

free=$(df -Pk "$backup_root" | awk 'END{print $4}')
(( free > 262144 )) || { echo "Insufficient backup space: ${free}KB free" >&2; exit 1; }

backup=$(mktemp -d "$backup_root/web-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXXXX")
stage="$backup/stage"
mkdir "$stage" "$backup/old" "$backup/failed"
echo "Backup: $backup"

(umask 022; tar --no-same-owner -xzf "$archive" -C "$stage")

grep -Eq "\"buildId\"[[:space:]]*:[[:space:]]*\"$id\"" "$stage/dist/manifest.json" || {
  echo "Stage manifest buildId mismatch" >&2
  exit 1
}
for required in index.html docs.html zh/index.html zh/docs.html THIRD_PARTY_NOTICES.md types/kiln-ui.d.ts docs/templates/dashboard.html dist/js/kiln-ui.min.js cli.tgz cli.sha256; do
  test -s "$stage/$required" || { echo "Missing required staged file: $required" >&2; exit 1; }
done
if [[ -n "$(find "$stage" -name '*.php' -print -quit)" ]]; then
  echo "Refusing to publish stage containing PHP files" >&2
  exit 1
fi

is_preserved() {
  case "$1" in
    .user.ini|.htaccess|.well-known|404.html) return 0 ;;
    *) return 1 ;;
  esac
}

shopt -s dotglob nullglob

rollback() {
  rc=$?
  trap - EXIT HUP INT TERM
  echo "Release failed (exit $rc), restoring $backup/old" >&2
  for entry in "$base"/*; do
    name=$(basename "$entry")
    if is_preserved "$name"; then continue; fi
    mv "$entry" "$backup/failed/"
  done
  for entry in "$backup/old"/*; do
    mv "$entry" "$base/"
  done
  echo "Restored previous release from $backup/old" >&2
  exit "$rc"
}
trap rollback EXIT
trap 'exit 1' HUP INT TERM

for entry in "$base"/*; do
  name=$(basename "$entry")
  if is_preserved "$name"; then continue; fi
  mv "$entry" "$backup/old/"
done

new_entries=()
for entry in "$stage"/*; do
  name=$(basename "$entry")
  if is_preserved "$name"; then continue; fi
  mv "$entry" "$base/"
  new_entries+=("$base/$name")
done

if [[ $(id -u) -eq 0 ]] && id www >/dev/null 2>&1 && (( ${#new_entries[@]} > 0 )); then
  chown -R www:www "${new_entries[@]}"
fi

fetch() {
  local url=$1 dest=$2
  shift 2
  local code
  code=$(curl --silent --show-error --max-time 8 --noproxy '*' -o "$dest" -w '%{http_code}' "$@" "$url") || return 1
  echo "$url $code"
  FETCH_CODE=$code
  return 0
}

verify_origin() {
  local origin=$1
  shift
  fetch "$origin/" "$backup/home" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Fq "Kiln UI" "$backup/home" || return 1

  fetch "$origin/docs.html" "$backup/docs" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Fq "kiln-ui" "$backup/docs" || return 1

  fetch "$origin/zh/" "$backup/zh-home" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Fq "Kiln UI" "$backup/zh-home" || return 1

  fetch "$origin/zh/docs.html" "$backup/zh-docs" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Fq "kiln-ui" "$backup/zh-docs" || return 1

  fetch "$origin/THIRD_PARTY_NOTICES.md" "$backup/notices" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1

  fetch "$origin/docs/templates/dashboard.html" "$backup/demo-dashboard" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Fq "Store Overview" "$backup/demo-dashboard" || return 1

  fetch "$origin/types/kiln-ui.d.ts" "$backup/types" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Fq "KilnUI" "$backup/types" || return 1

  fetch "$origin/dist/manifest.json" "$backup/manifest" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  grep -Eq "\"buildId\"[[:space:]]*:[[:space:]]*\"$id\"" "$backup/manifest" || return 1

  fetch "$origin/dist/js/kiln-ui.min.js" "$backup/js" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  cmp -s "$backup/js" "$base/dist/js/kiln-ui.min.js" || return 1

  fetch "$origin/cli.tgz" "$backup/cli.tgz" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  cmp -s "$backup/cli.tgz" "$base/cli.tgz" || return 1

  fetch "$origin/cli.sha256" "$backup/cli.sha256" "$@" || return 1
  [[ "$FETCH_CODE" == 200 ]] || return 1
  cmp -s "$backup/cli.sha256" "$base/cli.sha256" || return 1
}

https_enabled=0
if [[ "${KILN_FORCE_HTTPS_CHECK:-0}" == "1" ]]; then
  https_enabled=1
elif [[ -f "$nginx_conf" ]] && grep -Eq 'listen[[:space:]]+443\b' "$nginx_conf"; then
  https_enabled=1
fi

if [[ "$https_enabled" -eq 1 ]]; then
  verify_origin "https://$site" --resolve "$site:443:127.0.0.1"
  fetch "http://$site/" "$backup/http-check" --resolve "$site:80:127.0.0.1"
  [[ "$FETCH_CODE" =~ ^(200|301|302|308)$ ]] || { echo "Unexpected HTTP status: $FETCH_CODE" >&2; exit 1; }
else
  verify_origin "http://$site" --resolve "$site:80:127.0.0.1"
fi

trap - EXIT HUP INT TERM

{
  echo "deployed_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "buildId=$id"
  echo "digest=$digest"
} > "$backup/deployed.txt"

# Keep only the 5 most recent web-* backups.
backups=()
while IFS= read -r dir; do
  [[ -n "$dir" ]] && backups+=("$dir")
done < <(find "$backup_root" -mindepth 1 -maxdepth 1 -type d -name 'web-*' | sort -r)

if (( ${#backups[@]} > 5 )); then
  for old_backup in "${backups[@]:5}"; do
    rm -rf -- "$old_backup"
  done
fi

echo "Published $id"
