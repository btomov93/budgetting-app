import json
import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.db import engine
from app.routes import router

app = FastAPI(
    title="Hearth Budget API", version="0.1.0", docs_url="/api/docs", openapi_url="/api/openapi.json"
)
app.include_router(router)
logger = logging.getLogger("budget.requests")
logging.basicConfig(level=logging.INFO, format="%(message)s")
REQUESTS = Counter("budget_http_requests_total", "HTTP responses", ["method", "route", "status"])
LATENCY = Histogram("budget_http_request_seconds", "HTTP latency", ["route"])


@app.exception_handler(IntegrityError)
async def integrity_error(request, exc):
    return JSONResponse(status_code=409, content={"detail": "Duplicate name or record still in use"})


@app.middleware("http")
async def observe(request: Request, call_next):
    start, request_id = time.perf_counter(), uuid.uuid4().hex
    try:
        response = await call_next(request)
    except Exception:
        logger.error(json.dumps({"request_id": request_id, "event": "unhandled_error"}))
        response = JSONResponse(
            status_code=500, content={"detail": "Unexpected server error", "request_id": request_id}
        )
    route = getattr(request.scope.get("route"), "path", "unmatched")
    elapsed = time.perf_counter() - start
    REQUESTS.labels(request.method, route, str(response.status_code)).inc()
    LATENCY.labels(route).observe(elapsed)
    logger.info(
        json.dumps(
            {
                "request_id": request_id,
                "method": request.method,
                "route": route,
                "status": response.status_code,
                "duration_ms": round(elapsed * 1000, 2),
            }
        )
    )
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/api/health/live")
def live():
    return {"status": "ok"}


@app.get("/api/health/ready")
def ready():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1 FROM users LIMIT 1"))
    except Exception:
        return JSONResponse(status_code=503, content={"status": "unavailable"})
    return {"status": "ready"}


@app.get("/metrics", include_in_schema=False)
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
