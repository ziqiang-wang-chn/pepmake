"""
Visual SEO screenshot capture for PEPMAKE (pepmake.pages.dev).
Captures desktop, laptop, tablet, and mobile screenshots for all pages.
"""
import asyncio
import json
import os
import sys
from pathlib import Path

# We'll check if playwright is available
try:
    from playwright.async_api import async_playwright
except ImportError:
    print("Playwright not installed. Installing now...")
    import subprocess
    subprocess.check_call([sys.executable, "-m", "pip", "install", "playwright"])
    subprocess.check_call([sys.executable, "-m", "playwright", "install", "chromium"])
    from playwright.async_api import async_playwright

OUTPUT_DIR = Path(os.environ.get("OUTPUT_DIR", Path(__file__).resolve().parent.parent / "screenshots"))
FINDINGS_DIR = Path(os.environ.get("FINDINGS_DIR", Path(__file__).resolve().parent.parent / "findings"))

VIEWPORTS = {
    "desktop": {"width": 1920, "height": 1080},
    "laptop": {"width": 1366, "height": 768},
    "tablet": {"width": 768, "height": 1024},
    "mobile": {"width": 375, "height": 812},
}

PAGES = [
    {"name": "home", "hash": "#/", "file": "home"},
    {"name": "products", "hash": "#/products", "file": "products"},
    {"name": "blog", "hash": "#/blog", "file": "blog"},
    {"name": "custom", "hash": "#/custom", "file": "custom"},
    {"name": "quality", "hash": "#/quality", "file": "quality"},
    {"name": "faq", "hash": "#/faq", "file": "faq"},
    {"name": "contact", "hash": "#/contact", "file": "contact"},
    {"name": "checkout", "hash": "#/checkout", "file": "checkout"},
]

BASE_URL = "https://pepmake.pages.dev"


async def capture_page(page, context, page_info, vp_name, vp_size, output_dir):
    """Capture a single page at a given viewport."""
    page_path = output_dir / page_info["file"]
    page_path.mkdir(parents=True, exist_ok=True)

    url = f"{BASE_URL}{page_info['hash']}"
    print(f"  Navigating to {url} ({vp_name} {vp_size['width']}x{vp_size['height']})...")

    try:
        response = await page.goto(url, wait_until="networkidle", timeout=30000)
        status = response.status if response else "unknown"
        print(f"    HTTP Status: {status}")
    except Exception as e:
        print(f"    Navigation error: {e}")
        return None

    # Wait for React to render
    await page.wait_for_timeout(2000)

    # Check for #root content
    root_content = await page.evaluate("""() => {
        const root = document.getElementById('root');
        return root ? root.innerHTML.length : 0;
    }""")
    print(f"    Root content length: {root_content}")

    # Take full page screenshot
    filepath = str(page_path / f"{vp_name}.png")
    await page.screenshot(path=filepath, full_page=False)  # above the fold
    print(f"    Saved: {filepath}")

    # Take full-page screenshot
    filepath_full = str(page_path / f"{vp_name}_full.png")
    await page.screenshot(path=filepath_full, full_page=True)
    print(f"    Saved: {filepath_full}")

    return {"status": status, "root_content_length": root_content}


async def run_a11y_checks(page, page_info, vp_name):
    """Run accessibility checks on the page."""
    url = f"{BASE_URL}{page_info['hash']}"
    await page.goto(url, wait_until="networkidle", timeout=30000)
    await page.wait_for_timeout(2000)

    checks = {}

    # Check for aria-hidden on body (common SPA issue)
    aria_hidden = await page.evaluate("""() => {
        return document.body.hasAttribute('aria-hidden');
    }""")
    checks["body_aria_hidden"] = aria_hidden

    # Check viewport meta
    viewport_meta = await page.evaluate("""() => {
        const meta = document.querySelector('meta[name="viewport"]');
        return meta ? meta.getAttribute('content') : null;
    }""")
    checks["viewport_meta"] = viewport_meta

    # Check for lang attribute
    lang = await page.evaluate("""() => document.documentElement.lang || null""")
    checks["html_lang"] = lang

    # Check link tap targets (mobile only)
    if vp_name == "mobile":
        small_tap_targets = await page.evaluate("""() => {
            const interactive = document.querySelectorAll('a, button, [role="button"], input, select, textarea');
            const small = [];
            interactive.forEach(el => {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    if (rect.width < 44 || rect.height < 44) {
                        small.push({
                            tag: el.tagName,
                            text: (el.textContent || '').trim().substring(0, 50),
                            width: Math.round(rect.width),
                            height: Math.round(rect.height)
                        });
                    }
                }
            });
            return small;
        }""")
        checks["small_tap_targets"] = small_tap_targets[:20]  # limit

    # Check horizontal overflow
    overflow = await page.evaluate("""() => {
        const body = document.body;
        const html = document.documentElement;
        return {
            bodyOverflowX: getComputedStyle(body).overflowX,
            htmlOverflowX: getComputedStyle(html).overflowX,
            scrollWidth: body.scrollWidth,
            clientWidth: body.clientWidth,
            hasHorizontalScroll: body.scrollWidth > body.clientWidth + 2
        };
    }""")
    checks["overflow"] = overflow

    return checks


async def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    FINDINGS_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Output directory: {OUTPUT_DIR}")
    print(f"Findings directory: {FINDINGS_DIR}")
    print(f"Viewports: {list(VIEWPORTS.keys())}")
    print(f"Pages: {len(PAGES)}")

    all_findings = {
        "pages": {},
        "viewport_checks": {},
    }

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)

        for vp_name, vp_size in VIEWPORTS.items():
            print(f"\n{'='*60}")
            print(f"Viewport: {vp_name} ({vp_size['width']}x{vp_size['height']})")
            print(f"{'='*60}")

            context = await browser.new_context(
                viewport=vp_size,
                device_scale_factor=1,
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            )
            page = await context.new_page()

            for page_info in PAGES:
                print(f"\n  Page: {page_info['name']} ({page_info['hash']})")
                result = await capture_page(page, context, page_info, vp_name, vp_size, OUTPUT_DIR)

                if vp_name == "desktop":
                    # Only run a11y checks once per page
                    a11y = await run_a11y_checks(page, page_info, "desktop")
                    # Also run mobile-specific checks
                    mobile_context = await browser.new_context(
                        viewport=VIEWPORTS["mobile"],
                        device_scale_factor=2,
                        is_mobile=True,
                        user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
                    )
                    mobile_page = await mobile_context.new_page()
                    mobile_a11y = await run_a11y_checks(mobile_page, page_info, "mobile")
                    await mobile_context.close()

                    all_findings["pages"][page_info["name"]] = {
                        "desktop_a11y": a11y,
                        "mobile_a11y": mobile_a11y,
                        "capture_result": result
                    }

            await context.close()

        await browser.close()

    # Write findings JSON
    findings_path = FINDINGS_DIR / "visual_findings.json"
    findings_path.write_text(json.dumps(all_findings, indent=2, default=str))
    print(f"\nFindings written to: {findings_path}")

    return all_findings


if __name__ == "__main__":
    asyncio.run(main())
