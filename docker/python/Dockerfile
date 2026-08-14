FROM python:3.13-slim

RUN useradd --create-home --shell /usr/sbin/nologin runner
USER runner
WORKDIR /workspace

CMD ["python3", "--version"]
