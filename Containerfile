# ---- Stage 0: Build SPLAT! from source (cached unless splat/ submodule changes) ----
FROM python:3.11-slim AS splat-builder

RUN apt-get update && apt-get install -y build-essential libbz2-dev && apt-get clean

WORKDIR /splat
COPY splat/ .

RUN chmod +x build configure install && \
    sed -i.bak 's/-march=\$cpu/-march=native/g' build && \
    printf "8\n4\n" | ./configure && \
    ./build all

# ---- Stage 1: Build frontend ----
FROM node:22-slim AS frontend-builder

WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile

COPY src/ src/
COPY public/ public/
COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts ./
RUN npx vite build && cp -r public/* app/ui

# ---- Stage 2: Runtime ----
FROM python:3.11-slim

ENV HOME="/root"
ENV TERM=xterm

RUN apt-get update && apt-get install -y \
    gdal-bin \
    libgdal-dev \
    && apt-get clean
RUN pip install --no-cache-dir uv

WORKDIR /app

COPY pyproject.toml ./
RUN uv sync --no-dev

COPY app/ app/
COPY --from=frontend-builder /app/app/ui app/ui

# Copy SPLAT! binaries from builder stage
COPY --from=splat-builder /splat/splat splat/splat
COPY --from=splat-builder /splat/splat-hd splat/splat-hd
COPY --from=splat-builder /splat/utils/srtm2sdf splat/srtm2sdf
COPY --from=splat-builder /splat/utils/srtm2sdf-hd splat/srtm2sdf-hd
RUN chmod +x splat/*

RUN mkdir -p /data

EXPOSE 8080

ENV VIRTUAL_ENV=/app/.venv
ENV PATH=/app/.venv/bin:$PATH

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080"]
