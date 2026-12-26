# Frontend production deployment

The frontend deploys from production only after the matching GitHub Actions run has completed
successfully and its production image artifact is available. The production server polls GitHub
for that state; no self-hosted GitHub Actions runner or Docker Hub account is required.

## Architecture

1. GitHub-hosted Frontend checks runs the repository's required checks and produces dist/.
2. The Package production image job runs only after those checks pass on a push to production.
   It builds karboard-frontend:<commit-sha>-<run-attempt>, exports it to a compressed Docker
   archive, creates a SHA-256 checksum, and uploads both as one workflow artifact.
3. karboard-frontend-cd.service polls the production branch every 300 seconds.
4. The poller looks up the workflow run for the exact current branch SHA. It does nothing while the
   run is queued/in progress or if the run conclusion is not success.
5. Once the complete workflow run succeeds, the poller downloads the matching image artifact,
   verifies its checksum, loads the image, and invokes deploy/deploy.sh.
6. The deployment script checks both the container health check and the server's /healthz
   endpoint. If the new image fails either check, it attempts to restore the previously running
   image tag. The commit SHA is recorded as deployed only after deployment succeeds.

The server does not build application code or install frontend dependencies during each deploy.
The image was built on GitHub-hosted infrastructure from the dist/ artifact produced by the
successful checks job.

## Repository and server paths

The expected server checkout is:

/home/fpna/KarBoard/Frontend-cd

The systemd unit uses this path. If the checkout is elsewhere, update WorkingDirectory and
ExecStart in karboard-frontend-cd.service before installing it.

The Compose project is karboard-frontend and the default production binding is:

192.168.6.212:3000 -> container:80

FRONTEND_BIND_IP can override the host address. FRONTEND_HEALTH_URL can override the health
endpoint; by default the deploy script checks http://192.168.6.212:3000/healthz from the server.

## GitHub token

Create a fine-grained personal access token restricted to the Bored-ir/Frontend repository with
only these repository permissions:

- Contents: Read-only — read the production branch SHA.
- Actions: Read-only — read workflow runs and download their artifacts.

The token is read-only. Do not use a classic token with broad repo access unless the organization
cannot issue a fine-grained token. Do not commit the real token, put it in a command-line argument,
or place it in shell history.

## Server prerequisites

- Ubuntu server with systemd.
- Docker Engine and Docker Compose v2.
- The fpna account can run Docker commands (the existing backend deployment service already runs
  Docker Compose as fpna).
- curl, jq, unzip, sha256sum, flock, and Bash.
- Outbound HTTPS access to api.github.com and GitHub's artifact download storage.
- The checkout at /home/fpna/KarBoard/Frontend-cd contains the deployment files from production.

Install missing command-line dependencies if required:

    sudo apt-get update
    sudo apt-get install -y curl jq unzip

Check the checkout before updating it; do not discard local changes:

    git -C /home/fpna/KarBoard/Frontend-cd status -sb
    git -C /home/fpna/KarBoard/Frontend-cd remote -v
    git -C /home/fpna/KarBoard/Frontend-cd branch --show-current

If the checkout does not exist, clone the private repository using an SSH key already authorized
for Bored-ir/Frontend:

    git clone git@github-443:Bored-ir/Frontend.git /home/fpna/KarBoard/Frontend-cd

If the existing checkout is clean, update the deployment files after this change has merged:

    git -C /home/fpna/KarBoard/Frontend-cd fetch origin production
    git -C /home/fpna/KarBoard/Frontend-cd switch production
    git -C /home/fpna/KarBoard/Frontend-cd pull --ff-only origin production

## Install and start the polling service

First inspect the currently running frontend containers and port 3000. The first successful poll
will deploy the latest successful production image if no deployed SHA has yet been recorded. The
existing frontend container must be managed by the karboard-frontend Compose project for the
script to discover its image tag for rollback. If the current manual deployment uses another
Compose project or a standalone docker run container, plan that one-time migration before
starting this service; do not start it blindly against an occupied port.

    docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}'
    docker compose ls

Create a protected environment file for the token:

    sudo install -d -o root -g fpna -m 0750 /etc/karboard
    sudo install -o root -g fpna -m 0640 /dev/null /etc/karboard/frontend-cd.env
    sudoedit /etc/karboard/frontend-cd.env

Add this line, replacing the placeholder with the fine-grained token:

    GITHUB_TOKEN=github_pat_REPLACE_WITH_READ_ONLY_TOKEN

Install the systemd unit and start the monitor:

    sudo install -m 0644 \
      /home/fpna/KarBoard/Frontend-cd/deploy/karboard-frontend-cd.service \
      /etc/systemd/system/karboard-frontend-cd.service
    sudo systemctl daemon-reload
    sudo systemctl enable --now karboard-frontend-cd.service
    sudo systemctl status karboard-frontend-cd.service --no-pager -l

## Monitoring

For optional browser errors follow the [Sentry runbook](../docs/error-monitoring.md).
Only after privacy approval, set public Actions variables `FRONTEND_SENTRY_DSN` and
`FRONTEND_SENTRY_ORIGIN` for the production build. The workflow supplies the production
environment and commit SHA. Changing variables requires a new build. Nginx serves static
files and does not read these settings. Keep administrative tokens outside this pipeline.
The following journal commands concern the deployment service.

    sudo journalctl -u karboard-frontend-cd.service -f

Useful messages include:

- No changes — the current production SHA is already deployed.
- CI/image packaging is still ... — the workflow has not completed; no deployment is attempted.
- concluded failure — CI or image packaging failed; the server refuses to deploy that commit.
- Successful workflow run has no available artifact — the poller waits for the matching artifact.
- Deployment recorded — the new image passed health checks and its commit SHA was saved.

The deployed commit and image tag are stored under:

- /var/lib/karboard-frontend-cd/deployed.sha
- /var/lib/karboard-frontend-cd/deployed-image-tag

A failed deployment does not update deployed.sha, so the same successful CI artifact is retried on
the next poll. A failed CI run is not deployed; rerun the failed workflow or push a corrected commit.

## Rollback

The deployment script retains the previous Docker image tag and automatically attempts rollback if
the new container or host health endpoint fails. Inspect service logs and containers first:

    sudo journalctl -u karboard-frontend-cd.service -n 100 --no-pager
    docker compose --project-name karboard-frontend \
      --file /home/fpna/KarBoard/Frontend-cd/deploy/compose.yaml ps
    docker image ls karboard-frontend

To manually deploy a retained image tag:

    cd /home/fpna/KarBoard/Frontend-cd/deploy
    IMAGE_TAG=<previous-image-tag> bash ./deploy.sh

Do not prune previous karboard-frontend image tags until the current release has been verified and
a rollback target is no longer required.

## Updating deployment scripts

The poller and Compose/deployment scripts are loaded from the local repository checkout. The poller
does not rewrite or update its own checkout. When deployment scripts or the systemd unit change in
GitHub, review the changes, update this checkout deliberately, then restart the service:

    sudo systemctl restart karboard-frontend-cd.service

The backend deployment service, backend repository, and backend containers are independent and are
not modified by this frontend deployment process.

## Public origin and crawler policy

The build reads PUBLIC_SITE_ORIGIN from the process environment (GitHub Actions repository
variable of the same name). It defaults to the confirmed marketing origin
https://karboard.fpna.ir and accepts an HTTPS origin only. Rebuild after changing it.
The API origin remains separate.

Serve index.html only at the public root. Preserve the redirect from /index.html, the
non-indexable app.html fallback and the status codes in nginx.conf through any outer
proxy. Only the root belongs in sitemap.xml. Allow crawlers to see the noindex response.
Neither robots.txt nor indexing directives enforce authorization. Authentication,
authorization and errors for individual records remain the API's responsibility.

Run `node scripts/check-indexing.ts` and `bun run check:performance --public` after the
matching image goes live. See [audit evidence](../docs/performance-seo.md).
