from pathlib import Path

def test_web_package_exists():
    assert Path("apps/web/package.json").exists()

def test_layout_imports_globals_css():
    s = Path("apps/web/src/app/layout.tsx").read_text(encoding="utf-8")
    assert "globals.css" in s

def test_page_exists():
    assert Path("apps/web/src/app/page.tsx").exists()

def test_globals_css_exists():
    assert Path("apps/web/src/app/globals.css").exists()
