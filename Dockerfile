
FROM python:3.11-slim

WORKDIR /appabout:blank#blocked

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p data

EXPOSE 8000

CMD python -m app.seed && uvicorn app.main:app --host 0.0.0.0 --port 8000