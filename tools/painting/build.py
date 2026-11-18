"""Rebuild every scene from integer drawing instructions. Run from any directory."""

import sys

sys.dont_write_bytecode = True
from ferry import build as berth
from bridge import build as bridge
from pump import build as works
from instruments import build as equipment
from catwalk import crossing

if __name__ == "__main__":
    berth()
    bridge()
    works()
    equipment()
    crossing().save("crossing")
    crossing(True).save("crossing-night")
