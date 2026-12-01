"""Prints the page title of each URL given on the command line."""

import sys

import requests
from bs4 import BeautifulSoup


def title(url: str) -> str:
    page = requests.get(url, timeout=10)
    return BeautifulSoup(page.text, "html.parser").title.string or ""


if __name__ == "__main__":
    for url in sys.argv[1:]:
        print(title(url))
