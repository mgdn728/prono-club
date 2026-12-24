"""Notifications « Mes paris en direct » (logique serveur testée avec Node, voir notif_direct.test.mjs)."""
import shutil
import subprocess

import pytest

from conftest import RACINE


@pytest.mark.skipif(not shutil.which("node"), reason="Node.js absent")
def test_alertes_paris_en_direct():
    r = subprocess.run(["node", "--experimental-strip-types", "--test", str(RACINE / "tests" / "notif_direct.test.mjs")],
                       capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stdout[-3000:] + r.stderr[-2000:]
