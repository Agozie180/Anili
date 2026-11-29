"""Pack a completed static build for offline screening or hosting."""
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile
import sys


def pack(site, output):
    site = site.resolve()
    output = output.resolve()
    if not (site / "index.html").is_file():
        raise SystemExit("Build the series before packaging it.")
    with NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as temp:
        staging = Path(temp.name)
    try:
        with ZipFile(staging, "w", compression=ZIP_DEFLATED, compresslevel=6) as archive:
            for file in sorted(site.rglob("*")):
                relative = file.relative_to(site)
                if file in (staging, output) or any(part.startswith(".") for part in relative.parts):
                    continue
                if file.is_file() and not file.is_symlink():
                    archive.write(file, relative)
        staging.replace(output)
    finally:
        staging.unlink(missing_ok=True)
    print(f"{output} ({output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    pack(Path(sys.argv[1]), Path(sys.argv[2]))
