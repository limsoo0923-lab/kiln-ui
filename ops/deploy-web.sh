#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

site=kilnui.r-66.cn
target=workbench
server_ip=39.106.28.106
mode=${1:---check}

case "$mode" in
  --check|--build|--publish) ;;
  *) echo "Usage: $0 [--check|--build|--publish]" >&2; exit 2 ;;
esac

remote() {
  ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=10 \
    -o ServerAliveInterval=15 -o ServerAliveCountMax=4 "$target" "$@"
}

preflight() {
  [[ $(ssh -G "$target" 2>/dev/null | awk '$1=="hostname"{print $2}') == "$server_ip" ]] ||
    { echo "SSH 目标与生产服务器不一致" >&2; exit 1; }
  remote "bash -s -- $site check" < "$root/ops/install-web.sh"
}

if [[ $mode != --build ]]; then
  preflight
  if [[ $mode == --check ]]; then exit 0; fi
fi

npm run build
npm run build:docs
npm run check
npm test

id=$(node -e 'const fs = require("node:fs"); const m = JSON.parse(fs.readFileSync("dist/manifest.json", "utf8")); if (typeof m.buildId !== "string") process.exit(1); process.stdout.write(m.buildId);')
[[ "$id" =~ ^[a-f0-9]{16,64}$ ]] || { echo "Invalid buildId in dist/manifest.json: $id" >&2; exit 1; }
short_id=${id:0:12}

work=$(mktemp -d /tmp/kiln-ui-build.XXXXXXXX)
upload=""
cleanup() {
  rm -rf "$work"
  if [[ -n "$upload" ]]; then
    remote "rm -f -- $upload" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

stage="$work/pkg"
mkdir -p "$stage"

export COPYFILE_DISABLE=1
whitelist=(
  index.html
  docs.html
  zh
  AGENTS.md
  llms.txt
  skills
  types
  LICENSE
  THIRD_PARTY_NOTICES.md
  dist
  docs/assets
  docs/ai
  docs/templates
  docs/SPEC.md
  docs/INTEGRATION.md
  docs/docs.css
  docs/docs.js
  docs/home.css
  docs/home.js
  docs/playground.js
  docs/wp-sim.js
)

for item in "${whitelist[@]}"; do
  [[ -e "$item" ]] || { echo "Missing whitelist path: $item" >&2; exit 1; }
done

tar --exclude='.DS_Store' --exclude='._*' --exclude='*.php' \
  --exclude='docs/examples' --exclude='docs/_archive' \
  -cf - "${whitelist[@]}" | tar -xf - -C "$stage"

pkg_name=$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync("package.json","utf8")).name)')
pkg_ver=$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync("package.json","utf8")).version)')
mkdir -p "$work/pack" "$stage/releases"
npm pack --pack-destination "$work/pack" --silent >/dev/null
cli_tgz_src="$work/pack/${pkg_name}-${pkg_ver}.tgz"
[[ -s "$cli_tgz_src" ]] || { echo "Missing packed CLI tarball: $cli_tgz_src" >&2; exit 1; }
cp "$cli_tgz_src" "$stage/cli.tgz"
cp "$cli_tgz_src" "$stage/releases/${pkg_name}-${pkg_ver}.tgz"
cli_hash=$(shasum -a 256 "$stage/cli.tgz" | awk '{print $1}')
printf '%s  cli.tgz\n%s  releases/%s-%s.tgz\n' "$cli_hash" "$cli_hash" "$pkg_name" "$pkg_ver" > "$stage/cli.sha256"

if [[ $mode == --build ]]; then
  archive_dir=${KILN_DEPLOY_ARCHIVE_DIR:-/tmp}
  mkdir -p "$archive_dir"
  archive="$archive_dir/kiln-ui-web-${short_id}.tar.gz"
else
  archive="$work/kiln-ui-web-${short_id}.tar.gz"
fi

tar --exclude='.DS_Store' --exclude='._*' -C "$stage" -czf "$archive" .

archive_list="$work/archive.list"
tar -tzf "$archive" > "$archive_list"

if grep -Eq '\.php$|(^|/)(docs/examples|docs/_archive)(\/|$)|(^|/)\.env|(^|/)PROJECT_RULES\.md$' "$archive_list"; then
  echo "Archive contains forbidden files!" >&2
  grep -E '\.php$|(^|/)(docs/examples|docs/_archive)(\/|$)|(^|/)\.env|(^|/)PROJECT_RULES\.md$' "$archive_list" >&2
  exit 1
fi

for required in index.html docs.html zh/index.html zh/docs.html llms.txt skills/kiln-ui/SKILL.md skills/kiln-ui/references/check.md skills/kiln-ui/references/update.md LICENSE THIRD_PARTY_NOTICES.md types/kiln-ui.d.ts docs/templates/dashboard.html dist/manifest.json dist/js/kiln-ui.min.js cli.tgz cli.sha256 "releases/${pkg_name}-${pkg_ver}.tgz"; do
  grep -Eq "^(\./)?${required}$" "$archive_list" || { echo "Archive missing required file: $required" >&2; exit 1; }
done

hash=$(shasum -a 256 "$archive" | awk '{print $1}')
echo "$hash  $archive"

if [[ $mode == --build ]]; then exit 0; fi

upload=$(remote 'umask 077; mktemp /tmp/kiln-ui-upload.XXXXXXXX')
[[ $upload =~ ^/tmp/kiln-ui-upload\.[a-zA-Z0-9]+$ ]] || { echo "Unexpected upload path: $upload" >&2; exit 1; }
remote "cat > $upload" < "$archive"
remote "bash -s -- $site publish $upload $hash $id" < "$root/ops/install-web.sh"
