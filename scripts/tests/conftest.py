from collections.abc import Callable, Iterator

import pytest

from scripts.tests.local_site import LocalSite, Respond


@pytest.fixture
def start_site() -> Iterator[Callable[[Respond], LocalSite]]:
    """Starts local servers, and stops them when the test ends."""
    sites: list[LocalSite] = []

    def start(respond: Respond) -> LocalSite:
        sites.append(LocalSite(respond))
        return sites[-1]

    yield start
    for site in sites:
        site.shutdown()
        site.server_close()
