"""Pack a completed static build for offline screening or hosting."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import sys


def pack(site, output):
    if not (site / "index.html").is_file():
        raise SystemExit("Build the series before packaging it.")
    with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=6) as archive:
        for file in sorted(site.rglob("*")):
            if file.is_file() and not file.name.startswith("."):
                archive.write(file, file.relative_to(site))
    print(f"{output} ({output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    pack(Path(sys.argv[1]), Path(sys.argv[2]))
