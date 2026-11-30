import hashlib
import json
import re
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ERROR_CODES = ("401", "403", "404", "40x", "50x")


def test_default_error_stylesheet_supports_themes_errors_and_reduced_motion() -> None:
    css = (PROJECT_ROOT / "default" / "css" / "error.css").read_text(encoding="utf-8")

    for code in ERROR_CODES:
        assert f"body.error-page.error-{code}" in css
        block_match = re.search(rf"body\.error-page\.error-{code}\s*\{{(.*?)\}}", css, flags=re.DOTALL)
        assert block_match is not None
        block = block_match.group(1)
        assert "--sea-sun-dark:" in block
        assert "--sea-sun-light:" in block
        assert "--sea-horizon-dark:" in block
    assert "@media (prefers-color-scheme: dark)" in css
    assert "@media (prefers-reduced-motion: reduce)" in css
    assert "body.error-page::after" in css
    assert "z-index: -9996" in css
    assert ".error-art" in css


def test_sea_js_reads_atmosphere_css_variables_and_preserves_defaults() -> None:
    sea_js = (PROJECT_ROOT / "default" / "script" / "sea.js").read_text(encoding="utf-8")

    for uniform in ("uSunColorDark", "uSunColorLight", "uHorizonColorDark"):
        assert uniform in sea_js
    for var_name in ("--sea-sun-dark", "--sea-sun-light", "--sea-horizon-dark"):
        assert var_name in sea_js
    assert "sunDark: [1.0, 0.42, 0.055]" in sea_js
    assert "sunLight: [1.0, 0.98, 0.88]" in sea_js
    assert "horizonDark: [0.86, 0.33, 0.13]" in sea_js


def test_classic_error_stylesheet_is_legacy_safe_and_minimal() -> None:
    css = (PROJECT_ROOT / "classic" / "css" / "error.css").read_text(encoding="utf-8")

    for code in ERROR_CODES:
        assert f".classic-error-{code}" in css
    assert ".error-art" in css
    assert "var(--" not in css
    assert "color-mix(" not in css
    assert "backdrop-filter" not in css
    assert "clamp(" not in css
    assert ".error-box" not in css
    assert ".error-banner" not in css
    assert "box-shadow" not in css


def test_default_error_pages_preserve_invariants_and_use_generated_art() -> None:
    for code in ERROR_CODES:
        image_path = PROJECT_ROOT / "default" / "images" / f"error-{code}.jpg"
        assert image_path.is_file()

        html = (PROJECT_ROOT / "default" / f"{code}.html").read_text(encoding="utf-8")

        assert html.startswith('<?php include "header.php" ?>')
        assert html.count('src="offline.js?v=3"') == 1
        assert 'src="script/performance-monitor.js"' in html
        assert 'href="css/error.css"' in html
        assert f'src="images/error-{code}.jpg"' in html
        assert "images/eagle.png" not in html
        assert 'href="about.html"' in html
        assert f'class="error-page error-{code}"' in html
        assert "revealBackgroundOverlay" in html
        assert "getenv('DOMAIN')" not in html
        assert "!important" not in html

        # Ensure the PHP conditional <base> tag contains no literal '>' before '?>'
        base_match = re.search(r"<\?php\s+if\s*\(\$domain\).*?\?>", html, flags=re.DOTALL)
        assert base_match is not None
        assert ">" not in base_match.group(0)[:-2]


def test_classic_error_pages_are_basic_pure_html_with_tilde_headings() -> None:
    for code in ERROR_CODES:
        image_path = PROJECT_ROOT / "classic" / "images" / f"error-{code}.jpg"
        assert image_path.is_file()

        html = (PROJECT_ROOT / "classic" / f"{code}.html").read_text(encoding="utf-8")

        assert "<?php" not in html
        assert "<script" not in html.lower()
        assert "offline.js" not in html
        assert "css/reset.css" not in html
        assert 'href="css/error.css"' in html
        assert f'src="images/error-{code}.jpg"' in html
        assert "images/eagle.png" not in html
        assert 'href="about.html"' in html
        assert f'class="error-wrap classic-error-{code}"' in html
        assert 'class="error-box' not in html

        h1_match = re.search(r"<h1>(.*?)</h1>", html, flags=re.DOTALL)
        assert h1_match is not None
        heading = h1_match.group(1).strip()
        assert heading.startswith("~") and heading.endswith("~")
        assert "=" not in heading and "+" not in heading


def test_default_offline_manifest_includes_error_css_and_images() -> None:
    default_dir = PROJECT_ROOT / "default"
    manifest_bytes = (default_dir / "offline-manifest.json").read_bytes()
    manifest = json.loads(manifest_bytes)
    version = json.loads((default_dir / "offline-version.json").read_text(encoding="utf-8"))["version"]

    assert hashlib.sha256(manifest_bytes).hexdigest() == version
    assert "css/error.css" in manifest["files"]
    assert "script/sea.js" in manifest["files"]

    css_bytes = (default_dir / "css" / "error.css").read_bytes().replace(b"\r\n", b"\n")
    assert manifest["files"]["css/error.css"]["hash"] == hashlib.sha256(css_bytes).hexdigest()

    sea_bytes = (default_dir / "script" / "sea.js").read_bytes().replace(b"\r\n", b"\n")
    assert manifest["files"]["script/sea.js"]["hash"] == hashlib.sha256(sea_bytes).hexdigest()

    for code in ERROR_CODES:
        asset_key = f"images/error-{code}.jpg"
        assert asset_key in manifest["files"]
        img_bytes = (default_dir / "images" / f"error-{code}.jpg").read_bytes()
        assert manifest["files"][asset_key]["hash"] == hashlib.sha256(img_bytes).hexdigest()


def test_generate_sitemaps_excludes_all_error_pages() -> None:
    from tools.generate_sitemaps import EXCLUDE_FILENAMES

    for code in ERROR_CODES:
        assert f"{code}.html" in EXCLUDE_FILENAMES
