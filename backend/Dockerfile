FROM python:3.12-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy application first (needed for hatch to find packages)
COPY pyproject.toml .
COPY app/ ./app/
COPY scripts/ ./scripts/
COPY alembic.ini ./alembic.ini
COPY alembic/ ./alembic/
COPY *.py ./
COPY entrypoint.sh .

# Install Python dependencies
RUN pip install --no-cache-dir .

# Copy entrypoint script
COPY entrypoint.sh .
RUN chmod +x entrypoint.sh

# Run
EXPOSE 8000
ENTRYPOINT ["./entrypoint.sh"]
