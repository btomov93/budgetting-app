"""Repackage embedded SVG icons for the draw.io style parser."""
import base64
import re
from pathlib import Path
from xml.etree import ElementTree as ET

directory = Path(__file__).resolve().parent
document = ET.parse(directory / "hearth-infrastructure.drawio")
pattern = re.compile(r"image=data:image/svg\+xml;base64,([A-Za-z0-9+/=]+);")
count = 0
for cell in document.iter("mxCell"):
    style = cell.get("style", "")
    match = pattern.search(style)
    if match:
        assert ET.fromstring(base64.b64decode(match[1], validate=True)).tag.endswith("svg")
        cell.set("style", pattern.sub(r"image=data:image/svg+xml,\1;", style))
        count += 1
if not count:
    raise ValueError("No embedded icons found")
output = directory / "hearth-infrastructure-icons-fixed.drawio"
document.write(output, encoding="utf-8", xml_declaration=True)
print(f"{output.name}: {count} embedded SVG icons checked and repackaged")
