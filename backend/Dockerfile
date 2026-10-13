FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY pyproject.toml ./
COPY constraints.txt ./
COPY app ./app
RUN pip install --no-cache-dir -c constraints.txt . && useradd --uid 10001 --create-home app
COPY alembic.ini ./
COPY migrations ./migrations

FROM base AS test
RUN pip install --no-cache-dir -c constraints.txt '.[dev]'
COPY tests ./tests
USER app
CMD ["pytest", "-q"]

FROM base AS runtime
USER app
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-proxy-headers", "--no-access-log"]
