"""Structured logging configuration with JSON and text formatters."""

import logging
import logging.config
import os
import sys
from logging.handlers import RotatingFileHandler

from pythonjsonlogger import jsonlogger

from .config import get_settings

# Create logs directory first (before any logging setup)
# Use /tmp/logs in containers if /app/logs is not writable
try:
    os.makedirs("logs", exist_ok=True)
    LOG_DIR = "logs"
except PermissionError:
    os.makedirs("/tmp/logs", exist_ok=True)
    LOG_DIR = "/tmp/logs"


def setup_logging() -> None:
    """Configure structured logging with JSON formatter."""
    settings = get_settings()

    # Base logging config
    logging_config = {
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "json": {
                "()": jsonlogger.JsonFormatter,
                "format": "%(timestamp)s %(level)s %(name)s %(message)s %(exc_info)s",
                "timestamp": True,
            },
            "text": {
                "format": "[%(asctime)s] %(name)s - %(levelname)s - %(message)s",
                "datefmt": "%Y-%m-%d %H:%M:%S",
            },
            "detailed": {
                "format": "[%(asctime)s] %(name)s (%(filename)s:%(lineno)d) - %(levelname)s - %(message)s",
                "datefmt": "%Y-%m-%d %H:%M:%S",
            },
        },
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "level": settings.log_level,
                "formatter": settings.log_format,
                "stream": "ext://sys.stdout",
            },
            "file": {
                "class": "logging.handlers.RotatingFileHandler",
                "level": settings.log_level,
                "formatter": settings.log_format,
                "filename": f"{LOG_DIR}/app.log",
                "maxBytes": 104857600,  # 100MB
                "backupCount": 10,
            },
            "error_file": {
                "class": "logging.handlers.RotatingFileHandler",
                "level": "ERROR",
                "formatter": settings.log_format,
                "filename": f"{LOG_DIR}/error.log",
                "maxBytes": 104857600,  # 100MB
                "backupCount": 10,
            },
        },
        "loggers": {
            "app": {
                "level": settings.log_level,
                "handlers": ["console", "file", "error_file"],
                "propagate": False,
            },
            "uvicorn": {
                "level": settings.log_level,
                "handlers": ["console", "file"],
                "propagate": False,
            },
            "uvicorn.access": {
                "level": settings.log_level,
                "handlers": ["console", "file"],
                "propagate": False,
            },
            "sqlalchemy": {
                "level": "WARNING",
                "handlers": ["file"],
                "propagate": False,
            },
        },
        "root": {
            "level": settings.log_level,
            "handlers": ["console", "file"],
        },
    }

    # Apply configuration
    logging.config.dictConfig(logging_config)


def get_logger(name: str) -> logging.Logger:
    """Get a logger instance with the given name."""
    return logging.getLogger(name)
