# Online Compiler Backend

Backend scaffold for an online code compiler/executor. The first supported language is Python, executed inside one ephemeral Docker container per submission.

## Stack

- Fastify + TypeScript API
- BullMQ + Redis queue
- PostgreSQL submission storage
- Docker sandbox containers

## Local Setup

```bash
cp .env.example .env
npm install
docker build -t compiler-python:latest -f docker/python/Dockerfile .
# If running API/worker directly on the host, set DATABASE_URL and REDIS_URL to localhost services.
# Example: DATABASE_URL=postgres://compiler:compiler@localhost:5432/compiler 
npm run db:migrate
npm run dev:api
npm run dev:worker
```

For Compose:

```bash
cp .env.example .env
docker compose build
docker compose --profile build-only build python-runner
docker compose run --rm migrate
docker compose up api worker redis postgres
```

The worker needs access to Docker because sandbox containers are launched per job. In Compose this is done by mounting `/var/run/docker.sock` into the worker.

## API

Submit asynchronously:

```bash
curl -X POST http://localhost:3000/submit \
  -H 'content-type: application/json' \
  -d '{"language":"python","source_code":"print(\"hello\")","stdin":"","time_limit":2000,"memory_limit":128}'
```

Submit and wait briefly for the result:

```bash
curl -X POST 'http://localhost:3000/submit?wait=true' \
  -H 'content-type: application/json' \
  -d '{"language":"python","source_code":"print(\"hello\")"}'
```

Poll:

```bash
curl http://localhost:3000/status/<submission_id>
```

## Adding A Language

Add a new entry in `src/config/languages.ts` with:

- `id`
- `displayName`
- `sourceFile`
- sandbox `image`
- optional `compileCommand`
- `runCommand`

Then add a matching Dockerfile under `docker/<language>/` and build/tag it with the image name used by the config. The worker control flow does not need to change.

## Security Model

Untrusted code is never run by the API process or directly on the host. The worker creates a fresh Docker container for each submission using:

- `--network none`
- memory and swap limits
- one CPU
- PID limit
- read-only root filesystem
- writable `/tmp` tmpfs only
- read-only source mount
- dropped Linux capabilities
- `no-new-privileges`
- timeout kill

This is a development-grade Docker sandbox. For production, run workers on isolated hosts and consider gVisor, Kata Containers, or Firecracker for stronger tenant isolation.

## Tests

```bash
npm test
docker build -t compiler-python:latest -f docker/python/Dockerfile .
npm run test:integration
```

Integration tests require Docker.
