from pathlib import Path


def test_api_package_exists():
    assert Path("apps/api/package.json").exists()


def test_main_ts_contains_prefix_and_listen():
    s = Path("apps/api/src/main.ts").read_text(encoding="utf-8")
    assert "setGlobalPrefix('api')" in s
    assert "3001" in s


def test_health_controller_exists():
    assert Path("apps/api/src/health.controller.ts").exists()
