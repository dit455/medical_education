FROM python:3.9-slim

WORKDIR /backend

# Copy requirements first
COPY requirements.txt .

# Install dependencies with a longer network timeout
RUN python -m pip install --no-cache-dir --timeout=120 --retries=5 -r requirements.txt

# Copy application files
COPY . .

EXPOSE 5001

CMD ["python", "backend/app.py"]