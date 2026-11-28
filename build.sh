#!/usr/bin/env bash
# Render build script: install deps, collect static files, migrate, optional setup.
set -o errexit

pip install --upgrade pip
pip install -r requirements.txt

python manage.py collectstatic --noinput
python manage.py migrate --noinput

# Optional: create an admin user once (no shell access on Render's free plan).
if [[ -n "${DJANGO_SUPERUSER_USERNAME:-}" && -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]]; then
  python manage.py createsuperuser --noinput || echo "Superuser already exists, skipping."
fi

# Optional: load demo accounts and products (idempotent).
# Demo data must never block a deploy, so a failure here only warns.
if [[ "${SEED_DEMO:-False}" == "True" ]]; then
  python manage.py seed_demo || echo "WARNING: demo seeding failed (see error above); continuing deploy."
fi
