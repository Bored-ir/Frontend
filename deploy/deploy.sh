#!/usr/bin/env bash
set -Eeuo pipefail

: "${IMAGE_TAG:?IMAGE_TAG must be provided}"

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="$SCRIPT_DIR/compose.yaml"
HEALTH_URL="${FRONTEND_HEALTH_URL:-http://${FRONTEND_BIND_IP:-192.168.6.212}:3000/healthz}"

compose() {
  IMAGE_TAG="$IMAGE_TAG" docker compose \
    --project-name karboard-frontend \
    --file "$COMPOSE_FILE" \
    "$@"
}

current_container="$(compose ps -q frontend 2>/dev/null | head -n 1 || true)"
previous_image=""
previous_tag=""

if [[ -n "$current_container" ]]; then
  previous_image="$(docker inspect --format '{{.Config.Image}}' "$current_container" 2>/dev/null || true)"
fi

if [[ "$previous_image" == karboard-frontend:* ]]; then
  previous_tag="${previous_image#karboard-frontend:}"
fi

wait_for_healthy() {
  local container_id health

  for _ in $(seq 1 60); do
    container_id="$(compose ps -q frontend 2>/dev/null | head -n 1 || true)"

    if [[ -n "$container_id" ]]; then
      health="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container_id" 2>/dev/null || true)"

      case "$health" in
        healthy) return 0 ;;
        unhealthy|exited|dead) return 1 ;;
      esac
    fi

    sleep 2
  done

  return 1
}

wait_for_endpoint() {
  for _ in $(seq 1 30); do
    if curl --fail --silent --show-error --max-time 3 "$HEALTH_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done

  return 1
}

rollback() {
  if [[ -z "$previous_tag" ]]; then
    echo "::error::No previous KarBoard frontend image is available for rollback."
    return 1
  fi

  echo "Rolling back to karboard-frontend:$previous_tag"
  IMAGE_TAG="$previous_tag"

  if compose up -d --no-build --pull never && wait_for_healthy && wait_for_endpoint; then
    echo "Rollback completed and the previous container is healthy."
    return 0
  fi

  compose logs --tail=100 frontend || true
  echo "::error::Automatic rollback failed. Inspect the frontend container immediately."
  return 1
}

echo "Deploying karboard-frontend:$IMAGE_TAG"

if ! compose up -d --no-build --pull never; then
  compose logs --tail=100 frontend || true
  rollback || true
  exit 1
fi

if ! wait_for_healthy; then
  echo "::error::The new frontend container did not become healthy."
  compose logs --tail=100 frontend || true
  rollback || true
  exit 1
fi

if ! wait_for_endpoint; then
  echo "::error::The frontend host endpoint did not become healthy: $HEALTH_URL"
  compose logs --tail=100 frontend || true
  rollback || true
  exit 1
fi

echo "Deployment successful: karboard-frontend:$IMAGE_TAG"
compose ps
