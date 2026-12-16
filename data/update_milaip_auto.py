#!/usr/bin/env python3
"""Find and process the current MIL AIP PDF published by DFS."""

from __future__ import annotations

import re
import subprocess
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlsplit
from urllib.request import Request, urlopen


BASE_URL = "https://aip.dfs.de/MilAIP/"
LIST_URL = urljoin(BASE_URL, "scripts/getAmdtData.php?amdt=0")
PDF_RE = re.compile(
    r"^ET_MILAIP-\d{4}-\d{1,2}_"
    r"(?P<valid_from>20\d{2}-\d{2}-\d{2})_"
    r"(?P<valid_to>20\d{2}-\d{2}-\d{2})_en\.pdf$",
    re.IGNORECASE,
)


class LinkParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() != "a":
            return
        href = dict(attrs).get("href")
        if href:
            self.links.append(href)


def fetch_listing() -> str:
    request = Request(
        LIST_URL,
        headers={"User-Agent": "fp-milaip-updater/1.0", "Accept": "text/html"},
    )
    with urlopen(request, timeout=30) as response:
        if response.status != 200:
            raise RuntimeError(f"DFS listing request failed: HTTP {response.status}")
        return response.read().decode("utf-8")


def find_current_pdf(html: str) -> tuple[str, str]:
    parser = LinkParser()
    parser.feed(html)

    candidates = []
    for href in parser.links:
        pdf_url = urljoin(BASE_URL, href)
        content_values = parse_qs(urlsplit(pdf_url).query).get("content", [])
        if not content_values:
            continue

        filename = content_values[0]
        match = PDF_RE.fullmatch(filename)
        if not match:
            continue

        valid_from = date.fromisoformat(match.group("valid_from"))
        valid_to = date.fromisoformat(match.group("valid_to"))
        if valid_to < valid_from:
            raise ValueError(f"Invalid validity period in DFS filename: {filename}")
        candidates.append((valid_from, valid_to, filename, pdf_url))

    if not candidates:
        raise RuntimeError("No current English MIL AIP PDF found in DFS listing.")

    _, _, filename, pdf_url = max(candidates)
    return filename, pdf_url


def main() -> int:
    root = Path(__file__).resolve().parents[1]
    filename, pdf_url = find_current_pdf(fetch_listing())
    print(f"Selected DFS publication: {filename}")

    command = [
        sys.executable,
        str(Path(__file__).with_name("update_milaip_json.py")),
        "--pdf",
        pdf_url,
        "--validity-source",
        filename,
        "--json",
        str(root / "data" / "airfields_mil.json"),
        "--require-all-airfields",
    ]
    subprocess.run(command, cwd=root, check=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
