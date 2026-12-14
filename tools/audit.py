#!/usr/bin/env python3
"""Run structural, source, reproducibility, and browser audits for Nameora."""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
GENERATED_TRANSLATIONS = {
    Path('data/translations') / f'{language}.json'
    for language in ('en', 'de', 'es', 'fr', 'it', 'uk')
}
GENERATED_FILES = {
    Path('robots.txt'),
    Path('sitemap.xml'),
} | GENERATED_TRANSLATIONS


def generated_paths(root: Path) -> set[Path]:
    paths = set(GENERATED_FILES)
    paths.update(path.relative_to(root) for path in root.glob('*.html'))
    names_dir = root / 'names'
    if names_dir.exists():
        paths.update(path.relative_to(root) for path in names_dir.glob('*.html'))
    return paths


def normalized_generated_bytes(path: Path, root: Path) -> bytes:
    content = (root / path).read_bytes()
    if path == Path('sitemap.xml'):
        content = re.sub(
            rb'<lastmod>\d{4}-\d{2}-\d{2}</lastmod>',
            b'<lastmod>DATE</lastmod>',
            content,
        )
    return content


def run_generator(script: Path, cwd: Path, env: dict[str, str]) -> bool:
    result = subprocess.run(
        [sys.executable, str(cwd / script)],
        cwd=cwd,
        env=env,
        text=True,
        capture_output=True,
        check=False,
    )
    if result.stdout.strip():
        print(result.stdout.strip())
    if result.returncode:
        if result.stderr.strip():
            print(result.stderr.strip(), file=sys.stderr)
        print(f'FAIL: {script.name} exited with status {result.returncode}')
        return False
    return True


def check_reproducibility() -> bool:
    ignore = shutil.ignore_patterns(
        '.git', '__pycache__', '*.pyc', '*.zip', '.pytest_cache',
    )
    with tempfile.TemporaryDirectory(prefix='nameora-repro-') as temp:
        copy_root = Path(temp) / 'project'
        shutil.copytree(ROOT, copy_root, ignore=ignore)
        env = os.environ.copy()
        if not run_generator(Path('tools/build_translations.py'), copy_root, env):
            return False
        if not run_generator(Path('tools/build_site.py'), copy_root, env):
            return False

        current_paths = generated_paths(ROOT)
        rebuilt_paths = generated_paths(copy_root)
        differences = []
        if current_paths != rebuilt_paths:
            missing = sorted(str(path) for path in rebuilt_paths-current_paths)
            extra = sorted(str(path) for path in current_paths-rebuilt_paths)
            if missing:
                differences.append(f'generated outputs missing from workspace: {", ".join(missing[:10])}')
            if extra:
                differences.append(f'workspace outputs not generated: {", ".join(extra[:10])}')
        for path in sorted(current_paths & rebuilt_paths, key=str):
            if normalized_generated_bytes(path, ROOT) != normalized_generated_bytes(path, copy_root):
                differences.append(f'generated output differs after rebuild: {path}')
                if len(differences) >= 20:
                    break
        if differences:
            for difference in differences:
                print(f'FAIL: {difference}')
            return False
        print(f'PASS: {len(current_paths)} generated files reproduce from source inputs.')
        return True


def collect_reference_urls() -> list[str]:
    sources = json.loads((ROOT / 'data/names/sources.json').read_text(encoding='utf-8'))
    names = json.loads((ROOT / 'data/names/names.json').read_text(encoding='utf-8'))
    catalogues = json.loads((ROOT / 'data/names/catalogues.json').read_text(encoding='utf-8'))
    urls = {
        reference.get('url', '')
        for reference in sources.get('references', [])
        if isinstance(reference, dict)
    }
    for references in sources.get('nameReferences', {}).values():
        if isinstance(references, list):
            urls.update(references)
    for entries in catalogues['catalogues'].values():
        for entry in entries:
            urls.update(entry['sources'])
    for name in names:
        for snapshot in name.get('popularity', []):
            if isinstance(snapshot, dict):
                urls.add(snapshot.get('source', ''))
    return sorted(url for url in urls if isinstance(url, str) and url)


def request_status(url: str, method: str, timeout: float, use_range: bool = True) -> tuple[int | None, str]:
    headers = {'User-Agent': 'Nameora-Audit/1.0'}
    if method == 'GET' and use_range:
        headers['Range'] = 'bytes=0-0'
    request = Request(url, headers=headers, method=method)
    try:
        with urlopen(request, timeout=timeout) as response:
            return response.status, ''
    except HTTPError as error:
        return error.code, str(error.reason)
    except (URLError, TimeoutError, OSError) as error:
        return None, str(error)


def probe_reference(url: str, timeout: float) -> tuple[str, str]:
    status: int | None = None
    detail = ''
    for attempt in range(2):
        status, detail = request_status(url, 'HEAD', timeout)
        if status is not None and 200 <= status < 400:
            return 'reachable', f'HTTP {status}'
        if status in (401, 403, 405, 501):
            status, detail = request_status(url, 'GET', timeout)
            if status == 416:
                status, detail = request_status(url, 'GET', timeout, use_range=False)
            if status is not None and 200 <= status < 400:
                return 'reachable', f'HTTP {status} after GET fallback'
            if status in (401, 403, 429):
                return 'blocked', f'HTTP {status}; automated access is restricted'
        if attempt == 0 and (status is None or status == 429 or (status is not None and status >= 500)):
            time.sleep(0.25)
            continue
        break
    if status in (401, 403, 429, 405, 501):
        return 'blocked', f'HTTP {status}; automated access is restricted'
    if status is not None:
        return 'failed', f'HTTP {status} {detail}'.strip()
    return 'failed', detail or 'request failed without an HTTP response'


def check_external_references(workers: int, timeout: float) -> bool:
    urls = collect_reference_urls()
    results: dict[str, tuple[str, str]] = {}
    with ThreadPoolExecutor(max_workers=workers) as executor:
        futures = {executor.submit(probe_reference, url, timeout): url for url in urls}
        for future in as_completed(futures):
            url = futures[future]
            results[url] = future.result()

    counts = {status: sum(result[0] == status for result in results.values())
              for status in ('reachable', 'blocked', 'failed')}
    print(
        f'External references: {len(urls)} unique URLs; '
        f'{counts["reachable"]} reachable, {counts["blocked"]} restricted, '
        f'{counts["failed"]} failed.'
    )
    for url, (status, detail) in sorted(results.items()):
        if status != 'reachable':
            print(f'{status.upper()}: {url} — {detail}')
    return counts['failed'] == 0


def run_step(label: str, command: list[str]) -> bool:
    print(f'\n== {label} ==')
    result = subprocess.run(command, cwd=ROOT, text=True, check=False)
    if result.returncode:
        print(f'FAIL: {label} exited with status {result.returncode}')
        return False
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--skip-external', action='store_true', help='skip live external URL checks')
    parser.add_argument('--skip-browser', action='store_true', help='skip Playwright browser smoke tests')
    parser.add_argument('--skip-reproducibility', action='store_true', help='skip temporary rebuild comparison')
    parser.add_argument('--workers', type=int, default=4, help='parallel external checks (default: 4)')
    parser.add_argument('--timeout', type=float, default=10, help='external request timeout in seconds (default: 10)')
    args = parser.parse_args()
    if args.workers < 1 or args.timeout <= 0:
        parser.error('--workers and --timeout must be positive')

    failures = []
    if not run_step('Structural, translation, duplicate, sitemap and metadata checks',
                    [sys.executable, str(ROOT / 'tools/validate.py')]):
        failures.append('structural validation')
    if args.skip_reproducibility:
        print('\nSKIP: generated-file reproducibility check')
    elif not check_reproducibility():
        failures.append('generated-file reproducibility')
    if args.skip_external:
        print('\nSKIP: external reference reachability checks')
    elif not check_external_references(args.workers, args.timeout):
        failures.append('external reference reachability')
    if args.skip_browser:
        print('\nSKIP: browser smoke tests')
    elif not run_step('Playwright browser smoke tests',
                      [sys.executable, str(ROOT / 'tools/smoke_browser.py')]):
        failures.append('browser smoke tests')

    if failures:
        print(f'\nAUDIT FAILED: {", ".join(failures)}')
        return 1
    print('\nAUDIT PASSED: all enabled checks completed.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
