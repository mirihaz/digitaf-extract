FROM python:3.12-slim

WORKDIR /app

COPY parser/ /app/parser/
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt \
    && pip install --no-cache-dir -e /app/parser

COPY backend/ /app/backend/
WORKDIR /app/backend

COPY docker/backend-entrypoint.sh /app/backend-entrypoint.sh
RUN chmod +x /app/backend-entrypoint.sh

EXPOSE 8000
ENTRYPOINT ["/app/backend-entrypoint.sh"]
