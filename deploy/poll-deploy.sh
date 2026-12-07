#!/usr/bin/env bash
set -Eeuo pipefail

REPOSITORY="${GITHUB_REPOSITORY:-Bored-ir/Frontend}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-production}"
WORKFLOW_FILE="${DEPLOY_WORKFLOW_FILE:-frontend.yml}"
POLL_INTERVAL="${POLL_INTERVAL:-300}"
GITHUB_API_URL="${GITHUB_API_URL:-https://api.github.com}"
STATE_DIR="${STATE_DIR:-/var/lib/karboard-frontend-cd}"
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_SCRIPT="$SCRIPT_DIR/deploy.sh"

: "${GITHUB_TOKEN:?Set GITHUB_TOKEN in the systemd environment file.}"

if [[ ! "$POLL_INTERVAL" =~ ^[1-9][0-9]*$ ]]; then
  printf 'Invalid POLL_INTERVAL: %s\n' "$POLL_INTERVAL" >&2
  exit 1
fi

for command_name in curl jq unzip sha256sum docker flock; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    printf 'Required command is missing: %s\n' "$command_name" >&2
    exit 1
  fi
done

if [[ ! -f "$DEPLOY_SCRIPT" ]]; then
  printf 'Deployment script not found: %s\n' "$DEPLOY_SCRIPT" >&2
  exit 1
fi

docker compose version >/dev/null
mkdir -p "$STATE_DIR"

exec 9>"$STATE_DIR/deploy.lock"
if ! flock -n 9; then
  printf 'Another frontend deployment monitor is already running.\n' >&2
  exit 1
fi

log() {
  printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"
}

log_error() {
  log "ERROR: $*" >&2
}

github_headers() {
  printf 'header = "Authorization: Bearer %s"\n' "$GITHUB_TOKEN"
  printf 'header = "Accept: application/vnd.github+json"\n'
  printf 'header = "X-GitHub-Api-Version: 2022-11-28"\n'
}

api_get() {
  local url="$1"

  github_headers | curl \
    --config - \
    --fail \
    --silent \
    --show-error \
    --location \
    --retry 2 \
    --retry-delay 2 \
    --retry-all-errors \
    --connect-timeout 10 \
    --max-time 60 \
    "$url"
}

download_artifact() {
  local api_url="$1"
  local destination="$2"
  local headers_file http_code redirect_url

  headers_file="$(mktemp "$STATE_DIR/response-headers.XXXXXX")" || return 1

  if ! http_code="$(github_headers | curl \
    --config - \
    --silent \
    --show-error \
    --dump-header "$headers_file" \
    --output "$destination" \
    --write-out '%{http_code}' \
    --connect-timeout 10 \
    --max-time 60 \
    "$api_url")"; then
    rm -f "$headers_file"
    return 1
  fi

  case "$http_code" in
    200)
      rm -f "$headers_file"
      return 0
      ;;
    3??)
      # HTTP/2 header names are lowercase; HTTP header names are case-insensitive.
      redirect_url="$(awk 'tolower($1) == "location:" { sub(/^[^:]*:[[:space:]]*/, ""); sub(/\r$/, ""); value = $0 } END { print value }' "$headers_file")"
      rm -f "$headers_file"
      if [[ "$redirect_url" != https://* ]]; then
        log_error 'GitHub returned an invalid artifact download redirect.'
        return 1
      fi
      curl \
        --fail \
        --silent \
        --show-error \
        --location \
        --proto '=https' \
        --proto-redir '=https' \
        --retry 2 \
        --retry-delay 2 \
        --retry-all-errors \
        --connect-timeout 10 \
        --max-time 300 \
        --output "$destination" \
        "$redirect_url"
      ;;
    *)
      rm -f "$headers_file"
      log_error "Unexpected artifact download response: HTTP $http_code"
      return 1
      ;;
  esac
}

process_artifact() (
  set -Eeuo pipefail

  local remote_sha="$1"
  local run_id="$2"
  local run_attempt="$3"
  local artifact_url="$4"
  local image_tag="${remote_sha}-${run_attempt}"
  local temp_dir unpack_dir

  temp_dir="$(mktemp -d "$STATE_DIR/artifact.XXXXXX")" || return 1
  trap 'rm -rf -- "$temp_dir"' EXIT
  unpack_dir="$temp_dir/unpacked"
  mkdir -p "$unpack_dir" || return 1

  log "Downloading image artifact for run $run_id (attempt $run_attempt)."
  download_artifact "$artifact_url" "$temp_dir/artifact.zip" || return 1
  unzip -tq "$temp_dir/artifact.zip" >/dev/null || return 1
  unzip -q "$temp_dir/artifact.zip" -d "$unpack_dir" || return 1

  if [[ ! -s "$unpack_dir/frontend-image.tar.gz" || ! -s "$unpack_dir/frontend-image.tar.gz.sha256" ]]; then
    log_error 'Image artifact is missing the image archive or its checksum.'
    return 1
  fi

  (cd "$unpack_dir" && sha256sum --check frontend-image.tar.gz.sha256) || return 1

  log "Loading karboard-frontend:$image_tag."
  docker load --input "$unpack_dir/frontend-image.tar.gz" >/dev/null || return 1
  docker image inspect "karboard-frontend:$image_tag" >/dev/null || return 1

  log "Deploying commit ${remote_sha:0:8}."
  if ! IMAGE_TAG="$image_tag" bash "$DEPLOY_SCRIPT"; then
    log_error "Deployment failed for ${remote_sha:0:8}; the next poll will retry."
    return 1
  fi

  printf '%s\n' "$remote_sha" > "$STATE_DIR/deployed.sha.tmp" || return 1
  mv -f "$STATE_DIR/deployed.sha.tmp" "$STATE_DIR/deployed.sha" || return 1
  printf '%s\n' "$image_tag" > "$STATE_DIR/deployed-image-tag.tmp" || return 1
  mv -f "$STATE_DIR/deployed-image-tag.tmp" "$STATE_DIR/deployed-image-tag" || return 1
  log "Deployment recorded: ${remote_sha:0:8} ($image_tag)."
)

poll_once() {
  local branch_json remote_sha deployed_sha runs_json run_json
  local run_status conclusion run_id run_attempt artifact_name artifacts_json artifact_json artifact_url

  branch_json="$(api_get "$GITHUB_API_URL/repos/$REPOSITORY/branches/$DEPLOY_BRANCH")" || {
    log_error 'Could not query the latest branch commit.'
    return 1
  }
  remote_sha="$(jq -er '.commit.sha' <<<"$branch_json")" || {
    log_error 'GitHub branch response did not contain a commit SHA.'
    return 1
  }

  if [[ ! "$remote_sha" =~ ^[0-9a-f]{40}$ ]]; then
    log_error 'GitHub returned an invalid commit SHA.'
    return 1
  fi

  deployed_sha=''
  if [[ -f "$STATE_DIR/deployed.sha" ]]; then
    IFS= read -r deployed_sha < "$STATE_DIR/deployed.sha" || true
  fi

  if [[ "$remote_sha" == "$deployed_sha" ]]; then
    log "No changes. Frontend is up to date (${remote_sha:0:8})."
    return 0
  fi

  log "New develop commit detected: ${remote_sha:0:8}. Checking its CI and image package."
  runs_json="$(api_get "$GITHUB_API_URL/repos/$REPOSITORY/actions/workflows/$WORKFLOW_FILE/runs?branch=$DEPLOY_BRANCH&event=push&head_sha=$remote_sha&per_page=10")" || {
    log_error 'Could not query GitHub Actions workflow runs.'
    return 1
  }

  run_json="$(jq -c --arg sha "$remote_sha" '[.workflow_runs[] | select(.head_sha == $sha)] | sort_by(.run_number) | last // empty' <<<"$runs_json")" || return 1
  if [[ -z "$run_json" ]]; then
    log 'No push workflow run exists for this commit yet; waiting for CI.'
    return 0
  fi

  run_status="$(jq -r '.status // "unknown"' <<<"$run_json")" || return 1
  conclusion="$(jq -r '.conclusion // ""' <<<"$run_json")" || return 1
  run_id="$(jq -er '.id' <<<"$run_json")" || return 1
  run_attempt="$(jq -er '.run_attempt' <<<"$run_json")" || return 1

  if [[ "$run_status" != completed ]]; then
    log "CI/image packaging is still $run_status for ${remote_sha:0:8}."
    return 0
  fi

  if [[ "$conclusion" != success ]]; then
    log "CI/image packaging concluded '$conclusion' for ${remote_sha:0:8}; refusing deployment."
    return 0
  fi

  artifact_name="frontend-image-${run_id}-${run_attempt}"
  artifacts_json="$(api_get "$GITHUB_API_URL/repos/$REPOSITORY/actions/runs/$run_id/artifacts?per_page=100")" || {
    log_error "Could not query artifacts for workflow run $run_id."
    return 1
  }
  artifact_json="$(jq -c --arg name "$artifact_name" '[.artifacts[] | select(.name == $name and .expired == false)] | first // empty' <<<"$artifacts_json")" || return 1

  if [[ -z "$artifact_json" ]]; then
    log "Successful workflow run has no available '$artifact_name' artifact yet; waiting."
    return 0
  fi

  artifact_url="$(jq -er '.archive_download_url' <<<"$artifact_json")" || return 1
  process_artifact "$remote_sha" "$run_id" "$run_attempt" "$artifact_url"
}

if [[ "${1:-}" == --once ]]; then
  log "Running one deployment check for $REPOSITORY:$DEPLOY_BRANCH."
  poll_once
  exit $?
fi

if [[ $# -gt 0 ]]; then
  printf 'Usage: %s [--once]\n' "$0" >&2
  exit 2
fi

log "Frontend deployment monitor started for $REPOSITORY:$DEPLOY_BRANCH."
log "Polling GitHub Actions every $POLL_INTERVAL seconds."

while true; do
  if ! poll_once; then
    log_error 'Polling cycle failed; it will be retried.'
  fi
  sleep "$POLL_INTERVAL"
done
