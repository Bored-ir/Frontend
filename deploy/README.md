# Production deployment

Production deploys from `develop` after the existing `Frontend checks` job succeeds.

## Architecture

1. GitHub-hosted CI runs the repository checks and creates `dist/`.
2. GitHub-hosted packaging builds the Nginx image and uploads a compressed Docker image artifact.
3. A repository-scoped self-hosted runner on the Ubuntu production server downloads and loads that image.
4. `deploy/deploy.sh` updates the Compose service and waits for its Docker health check.
5. If the new container does not become healthy, the script attempts to restore the previously running image tag.

The production server does not need access to Docker Hub or the npm package registry for each deployment.

## Self-hosted runner

Register one Linux x64 runner at repository scope with the custom label:

`karboard-deploy`

The runner account needs access to the Docker socket and Docker Compose. Do not use this runner for pull-request jobs. The deployment job is restricted to pushes to `develop` after CI succeeds.

Docker group membership is effectively root-equivalent. Keep this runner dedicated to this repository and only allow trusted changes to reach `develop`.

## Production binding

The Compose service binds:

`192.168.6.212:3000 -> container:80`

Set `FRONTEND_BIND_IP` only if the server's internal address changes.

## Rollback

Each workflow run uses a unique image tag based on the commit SHA and run attempt. The deployment script records the currently running image before updating the service. If the new container fails its health check, it attempts to redeploy the previous image.

Previous image tags are intentionally retained for rollback. Periodically inspect disk usage and prune obsolete images after confirming they are no longer needed.
