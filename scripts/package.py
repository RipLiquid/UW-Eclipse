"""Package only the runtime assets and verify the store ZIP contents."""
import hashlib
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    "manifest.json", "appearance.js", "component-definitions.js", "theme-core.js",
    "theme.js", "theme.css", "popup.html", "popup.css", "popup.js",
    "icons/16.png", "icons/32.png", "icons/48.png", "icons/128.png",
)


def main():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    output = ROOT / "dist" / f"UW-Eclipse-{version}.zip"
    output.parent.mkdir(exist_ok=True)
    referenced = {
        manifest["action"]["default_popup"],
        *manifest["action"]["default_icon"].values(),
        *manifest["icons"].values(),
    }
    for script in manifest["content_scripts"]:
        referenced.update(script.get("js", []))
        referenced.update(script.get("css", []))
    missing = referenced.difference(FILES)
    if missing:
        raise ValueError(f"Manifest references assets missing from package: {sorted(missing)}")
    sources = {name: (ROOT / name).read_bytes() for name in FILES}
    with ZipFile(output, "w", compression=ZIP_DEFLATED) as archive:
        for name, data in sorted(sources.items()):
            info = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            archive.writestr(info, data)

    with ZipFile(output) as archive:
        assert archive.testzip() is None
        assert set(archive.namelist()) == set(sources)
        for name, data in sources.items():
            assert archive.read(name) == data
    print(f"{output.name}: {len(sources)} runtime files")
    print(f"SHA-256 {hashlib.sha256(output.read_bytes()).hexdigest()}")


if __name__ == "__main__":
    main()
