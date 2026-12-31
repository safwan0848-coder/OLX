#!/usr/bin/env python
"""Django's command-line utility for administrative tasks."""
import os
import sys


def configure_utf8_output():
    """Make console output UTF-8 safe on Windows (cp1252) consoles.

    AI/user text can contain characters such as the rupee sign (₹) or a
    narrow no-break space, which cannot be encoded as cp1252. Without this,
    a debug print() raises UnicodeEncodeError and can turn a handler that
    should return 503 into an unhandled 500.
    """
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if reconfigure is not None:
            reconfigure(encoding="utf-8", errors="replace")


def main():
    """Run administrative tasks."""
    configure_utf8_output()
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc
    execute_from_command_line(sys.argv)


if __name__ == '__main__':
    main()
