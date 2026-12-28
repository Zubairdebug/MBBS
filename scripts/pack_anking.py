"""Local only. Run python scripts/pack_anking.py [--input deck.apkg] [--subjects all].

Python 3.14+ supports modern zstd Anki exports. Older Pythons can read the live
profile or legacy exports. Pillow is optional. No deck data belongs in Git.
"""
import argparse
import ast
from collections import Counter, defaultdict
from contextlib import contextmanager, closing
from datetime import datetime, timezone
import html
import io
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import tempfile
import unicodedata
from urllib.parse import unquote
import zipfile

try:
    from PIL import Image, ImageOps
except ImportError:
    Image = None

ROOT = Path(__file__).resolve().parents[1]
PREFIX = "#ak_step1_v12::"
FIELDS = {
    "text": "Text", "extra": "Extra", "firstaid": "First Aid", "fa": "First Aid",
    "sketchy": "Sketchy", "sketchypharm": "Sketchy", "sketchypath": "Sketchy",
    "sketchy2": "Sketchy", "pathoma": "Pathoma", "boardsandbeyond": "Boards and Beyond",
    "bb": "Boards and Beyond", "boardsbeyond": "Boards and Beyond", "pixorize": "Pixorize",
}
IMAGE = re.compile(r"""(<img\b[^>]*?\s+src\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", re.I)
CLOZE = re.compile(r"\{\{c(\d+)::", re.I)


def normalize(s):
    return " ".join(re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", s).casefold()))


def plain(s):
    return normalize(html.unescape(re.sub(r"<[^>]*>", " ", s)))


def cloze_text(text):
    """Separate each deletion's answer from the full sentence, including nested clozes."""
    answers = defaultdict(list)

    def expand(start=0, depth=0):
        parts = []
        while start < len(text):
            match = CLOZE.match(text, start)
            if match and depth < 30:
                value, start = expand(match.end(), depth + 1)
                answers[int(match[1])].append(value)
                parts.append(value)
            elif depth and text.startswith("}}", start):
                return "".join(parts).split("::", 1)[0], start + 2
            else:
                parts.append(text[start])
                start += 1
        return "".join(parts), start

    return plain(expand()[0]), {k: plain(" ".join(v)) for k, v in answers.items()}


def profile_path(profile):
    base = Path(os.environ.get("APPDATA", Path.home() / "AppData/Roaming")) / "Anki2"
    paths = sorted(base.glob("*/collection.anki2"), key=lambda p: p.stat().st_mtime, reverse=True)
    if profile:
        paths = [p for p in paths if p.parent.name.casefold() == profile.casefold()]
    if not paths:
        raise ValueError("No Anki profile found. Use --profile NAME or --input PATH.")
    if len(paths) > 1:
        print("Using the most recently modified profile. Override with --profile NAME.")
    return paths[0]


def protobuf_fields(data):
    """Read the length-delimited fields of Anki's MediaEntries and MediaEntry."""
    pos = 0

    def integer():
        nonlocal pos
        n = 0
        for shift in range(0, 70, 7):
            if pos >= len(data):
                break
            byte = data[pos]
            pos += 1
            n |= (byte & 127) << shift
            if byte < 128:
                return n
        raise ValueError("Invalid Anki media index")

    while pos < len(data):
        key = integer()
        wire = key & 7
        if wire == 0:
            integer()
        elif wire == 2:
            size = integer()
            if size > len(data) - pos:
                raise ValueError("Truncated Anki media index")
            yield key >> 3, data[pos:pos + size]
            pos += size
        elif wire in (1, 5):
            pos += 8 if wire == 1 else 4
        else:
            raise ValueError("Unsupported Anki media index")


@contextmanager
def collection(source, work):
    """SQLite only sees the temporary copy, including pending WAL transactions."""
    db = work / "collection.anki2"
    if source.is_dir():
        source = source / db.name
    if not source.is_file():
        raise ValueError("Collection or export not found. Check --input.")
    if source.suffix.lower() != ".apkg":
        for attempt in range(3):
            files = [source, Path(str(source) + "-wal"), Path(str(source) + "-journal")]

            def stamp():
                return [p.stat().st_mtime_ns if p.exists() else None for p in files]

            before = stamp()
            for p in files:
                target = work / p.name
                if p.exists():
                    shutil.copyfile(p, target)
                elif target.exists():
                    target.unlink()
            if before == stamp():
                break
        else:
            raise ValueError("Collection is changing. Finish syncing Anki and retry.")
        media = source.with_name("collection.media").resolve()

        def read_image(name):
            path = (media / name).resolve()
            return path.read_bytes() if path.parent == media and path.is_file() else None

        yield work / source.name, read_image
        return

    with zipfile.ZipFile(source) as archive:
        member = next((n for n in ("collection.anki21b", "collection.anki21", "collection.anki2")
                       if n in archive.NameToInfo), None)
        if not member:
            raise ValueError("No Anki collection in this archive")
        modern = member.endswith("21b")
        if modern:
            try:
                from compression import zstd
            except ImportError:
                raise ValueError("Use Python 3.14+ for this .apkg, a legacy export, or the local profile.")

        def stream(name):
            raw = archive.open(name)
            return zstd.open(raw, "rb") if modern else raw

        with stream(member) as src, db.open("wb") as dst:
            shutil.copyfileobj(src, dst)
        lookup = {}
        if "media" in archive.NameToInfo:
            with stream("media") as src:
                data = src.read()
            if modern:
                for key, entry in protobuf_fields(data):
                    if key == 1:
                        lookup[dict(protobuf_fields(entry))[1].decode()] = str(len(lookup))
            else:
                lookup = {v: k for k, v in json.loads(data).items()}

        def read_image(name):
            key = lookup.get(name)
            if key and key.isdecimal() and key in archive.NameToInfo:
                with stream(key) as src:
                    return src.read()

        yield db, read_image


def fields_by_model(db, tables):
    columns = defaultdict(dict)
    if "fields" in tables:
        for mid, pos, name in db.execute("select ntid,ord,name from fields"):
            columns[mid][pos] = name
    elif "col" in tables:
        models = json.loads(db.execute("select models from col").fetchone()[0] or "{}")
        for mid, model in models.items():
            for pos, field in enumerate(model["flds"]):
                columns[int(mid)][field.get("ord", pos)] = field["name"]
    if not columns:
        raise ValueError("Cannot find Anki note field definitions")
    return columns


def read_fields(columns, raw):
    fields = {}
    for pos, value in enumerate(raw.split("\x1f")):
        label = FIELDS.get(normalize(columns.get(pos, "")).replace(" ", ""))
        if label and value.strip():
            fields[label] = "<br>".join(filter(None, [fields.get(label), value.strip()]))
    return fields


def tag_terms(text):
    words = set(normalize(text).split())
    # Resource tags often group drug names by a plural class or organ system.
    words.update(s[:-1] for s in list(words) if len(s) > 4 and s.endswith("s") and not s.endswith("ss"))
    aliases = {"cardiology": "cardiovascular", "neurology": "cns", "neuropharmacology": "cns",
               "kidney": "renal", "hematology": "blood", "antibiotic": "antimicrobial",
               "analgesic": "pain", "nsaid": "nsaids", "antiinflammatory": "inflammation"}
    words.update(aliases[s] for s in list(words) if s in aliases)
    return words


def registry():
    # Only extract quoted chapter metadata. Do not execute the hub's JavaScript.
    hub = (ROOT / "index.html").read_text(encoding="utf8")
    body = re.search(r"const\s+CHAPTERS\s*=\s*\[(.*?)\n\s*\];", hub, re.S)[1]
    values = re.compile(r"""(\w+)\s*:\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")""")
    chapters = []
    for part in re.split(r"\{\s*(?=id\s*:)", body)[1:]:
        c = {k: ast.literal_eval(v) for k, v in values.findall(part)}
        c["subject"] = subject_key(c.get("subject", "pharma"))
        c["terms"] = tag_terms(" ".join(c.get(k, "") for k in ("title", "short", "words")))
        c["terms"] -= set("and of the in part drug drugs general chapter pharmacology pathology first aid".split())
        c["terms"] = {t for t in c["terms"] if len(t) >= 3}
        chapters.append(c)
    if not chapters:
        raise ValueError("Missing chapter registry")
    return chapters


ALIASES = {
    "pharmacology": "pharma", "pharm": "pharma", "pathology": "patho", "path": "patho",
    "physiology": "physio", "microbiology": "micro", "biochemistry": "biochem",
    "immunology": "immuno", "anatomy": "anatomy",
}
RESOURCES = {"sketchypharm": "pharma", "sketchypath": "patho", "pathoma": "patho",
             "sketchymicro": "micro", "sketchybiochem": "biochem"}
SHARED = {"firstaid", "fa", "bb", "boardsandbeyond", "pixorize"}


def subject_key(value):
    key = normalize(value).replace(" ", "")
    return ALIASES.get(key, key)


def classify(tags, chapters, requested, token_index):
    paths = [tag[len(PREFIX):].split("::") for tag in tags if tag.casefold().startswith(PREFIX)]
    if not paths:
        return None
    scored = Counter()
    routes = []
    for path in paths:
        labels = [re.sub(r"^[\W_\d]+", "", label).replace("_", " ") for label in path]
        keys = [subject_key(label) for label in labels]
        source = keys[0]
        explicit = RESOURCES.get(source)
        if explicit:
            scored[explicit] += 5
        for key in keys:
            if key in set(ALIASES.values()) | requested:
                scored[key] += 3
        routes.append((source, labels, tag_terms(" ".join(labels[1:]))))
    candidates = [k for k in scored if "all" in requested or k in requested]
    if scored and not candidates:
        return None
    # First Aid, B&B and Pixorize also have system-only paths. Infer subject
    # from registry keywords when an explicit subject component is absent.
    if not candidates and "all" not in requested and not any(r[0] in SHARED for r in routes):
        return None
    choices = candidates or (set(c["subject"] for c in chapters) if "all" in requested else requested)
    best, best_score, best_route = None, 0, routes[0]
    # Only score overlapping pairs. Registry and tag order break ties as before.
    pairs = {(i, j) for j, (_, _, tokens) in enumerate(routes)
             for token in tokens for i in token_index.get(token, ())}
    for i, j in sorted(pairs):
        chapter, route = chapters[i], routes[j]
        if chapter["subject"] not in choices:
            continue
        common = chapter["terms"] & route[2]
        score = sum(1 + min(len(t), 12) / 12 for t in common)
        if RESOURCES.get(route[0]) == chapter["subject"]:
            score += 0.5
        if score > best_score:
            best, best_score, best_route = chapter, score, route
    # Keep ambiguous shared-resource tags available for manual review. A path
    # explicitly tagged with an unselected subject was excluded above.
    subject = best["subject"] if best else (max(candidates, key=scored.get) if candidates else "unsorted")
    topic = next((s for s in reversed(best_route[1][1:]) if s.strip()), "General")
    return subject, best["id"] if best else "unsorted", topic


class Concepts:
    def __init__(self):
        raw = (ROOT / "brain/graph.js").read_text(encoding="utf8")
        names = json.JSONDecoder().raw_decode(raw.split("window.BRAIN", 1)[1].split("=", 1)[1].lstrip())[0]["names"]
        self.terms = defaultdict(list)
        for row in names:
            name = row[0] if isinstance(row, list) else row["name"]
            words = normalize(name).split()
            if words:
                self.terms[words[0]].append((words, name))
        self.answers = defaultdict(list)
        self.stems = defaultdict(list)

    def find(self, text):
        tokens = text.split()
        return {name for i, token in enumerate(tokens)
                for words, name in self.terms.get(token, ())
                if tokens[i:i + len(words)] == words}

    def add(self, idx, stem_hits, answer):
        direct = self.find(answer)
        for name in direct:
            self.answers[name].append(idx)
        for name in stem_hits - direct:
            self.stems[name].append(idx)

    def index(self):
        return {name: self.answers[name] + self.stems[name]
                for name in sorted(self.answers.keys() | self.stems.keys())}


class Media:
    def __init__(self, archive, read):
        self.archive, self.read = archive, read
        self.names = {}
        self.compressed = self.size = self.missing = 0

    def replace(self, match):
        name = html.unescape(next(v for v in match.groups()[1:] if v is not None))
        key = unquote(name)
        if key not in self.names:
            self.names[key] = self.pack(name)
        target = self.names[key]
        return match[1] + '"' + html.escape(target, quote=True) + '"'

    def pack(self, name):
        decoded = unquote(name)
        if not decoded or re.search(r"[/\\:\x00]", decoded) or decoded in (".", ".."):
            return ""
        data = self.read(name)
        if data is None and decoded != name:
            data = self.read(decoded)
        if not data:
            self.missing += 1
            return ""
        suffix = Path(decoded).suffix.lower()
        target = decoded
        if Image:
            try:
                with Image.open(io.BytesIO(data)) as image:
                    if not getattr(image, "is_animated", False):
                        image = ImageOps.exif_transpose(image)
                        if image.width > 1200:
                            image = image.resize((1200, max(1, round(image.height * 1200 / image.width))),
                                                 getattr(Image, "Resampling", Image).LANCZOS)
                        output = io.BytesIO()
                        image.save(output, "WEBP", quality=78)
                        data = output.getvalue()
                        target = decoded + ".webp" if suffix != ".webp" else decoded
                        self.compressed += 1
            except (OSError, ValueError, KeyError, Image.DecompressionBombError):
                pass  # Unsupported format or Pillow without WebP support.
        if "media/" + target in self.archive.NameToInfo:
            target = str(len(self.names)) + "-" + target
        self.archive.writestr("media/" + target, data, compress_type=zipfile.ZIP_STORED)
        self.size += len(data)
        count = len(self.archive.filelist)
        if count % 500 == 0:
            print(f"Packed {count:,} images ({self.compressed:,} compressed, {self.size/1e6:.1f} MB)", flush=True)
        return target


def build(db, archive, read_image, subjects):
    chapters = registry()
    token_index = defaultdict(list)
    for i, chapter in enumerate(chapters):
        for token in chapter["terms"]:
            token_index[token].append(i)
    concepts = Concepts()
    tables = {row[0] for row in db.execute("select name from sqlite_master where type='table'")}
    models = fields_by_model(db, tables)
    ords = defaultdict(set)
    if "cards" in tables:
        for nid, ordinal in db.execute("select nid,ord from cards"):
            ords[nid].add(ordinal + 1)
    cards, by_chapter, counts = [], defaultdict(list), Counter()
    media = Media(archive, read_image)
    skipped = 0
    for nid, mid, raw_tags, raw_fields in db.execute("select id,mid,tags,flds from notes order by id"):
        tags = [t for t in raw_tags.split() if t.casefold().startswith(PREFIX)]
        mapped = classify(tags, chapters, subjects, token_index)
        if not mapped:
            continue
        subject, chapter, topic = mapped
        fields = read_fields(models.get(mid, {}), raw_fields)
        if "Text" not in fields:
            skipped += 1
            continue
        sentence, answers = cloze_text(fields["Text"])
        stem_hits = concepts.find(sentence)
        fields = {k: IMAGE.sub(media.replace, v) for k, v in fields.items()}
        deletions = (ords[nid] & answers.keys()) or answers.keys() or [1]
        for cloze in sorted(deletions):
            idx = len(cards)
            cards.append(dict(id=idx, fields=fields, cloze=cloze, subject=subject, chapter=chapter,
                              topic=topic, tags=tags))
            counts[subject] += 1
            by_chapter[chapter].append(idx)
            concepts.add(idx, stem_hits, answers.get(cloze, ""))
            if len(cards) % 500 == 0:
                print(f"Packed {len(cards):,} cards", flush=True)
    if not cards:
        raise ValueError("No matching v12 Text cards. Check the profile, tags and --subjects.")
    by_name = concepts.index()
    manifest = dict(version=1, built=datetime.now(timezone.utc).isoformat(), subjects=counts,
                    cards=len(cards), images=len(archive.namelist()), compressed=media.compressed,
                    image_bytes=media.size, missing=media.missing, concepts=len(by_name),
                    chapters=len(set(by_chapter) - {"unsorted"}), unsorted=len(by_chapter["unsorted"]))
    for name, data in (("manifest", manifest), ("cards", cards),
                       ("by_chapter", by_chapter), ("by_name", by_name)):
        archive.writestr(name + ".json", json.dumps(data, ensure_ascii=False, separators=(",", ":")),
                         compress_type=zipfile.ZIP_DEFLATED)
    if skipped:
        print(f"Skipped {skipped} notes without a Text field.")
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="Anki .apkg, profile directory or collection.anki2")
    parser.add_argument("--profile", help="Anki profile name for automatic discovery")
    parser.add_argument("--subjects", default="pharma,patho", help="Comma list of subjects, or all")
    parser.add_argument("--output", type=Path, default=ROOT / "private/anking_pack.mbbs")
    args = parser.parse_args()
    subjects = {subject_key(s) for s in args.subjects.split(",") if s.strip()}
    if not subjects or args.output.suffix.lower() != ".mbbs":
        parser.error("Supply at least one subject and a .mbbs output path.")
    if not Image:
        print("Pillow unavailable. Keeping original images.")
    try:
        source = args.input or profile_path(args.profile)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp, collection(source, Path(tmp)) as (path, read):
            with closing(sqlite3.connect(path)) as db:
                db.create_collation("unicase", lambda a, b: (a.lower() > b.lower()) - (a.lower() < b.lower()))
                db.execute("pragma query_only=on")
                db.execute("pragma trusted_schema=off")
                with tempfile.NamedTemporaryFile(dir=args.output.parent, suffix=".mbbs.tmp", delete=False) as f:
                    staging = Path(f.name)
                try:
                    with zipfile.ZipFile(staging, "w") as archive:
                        result = build(db, archive, read, subjects)
                    staging.replace(args.output)
                finally:
                    staging.unlink(missing_ok=True)
    except (OSError, sqlite3.Error, ValueError, KeyError, zipfile.BadZipFile) as error:
        parser.error(str(error))
    print(f"{result['cards']} cards: " + ", ".join(f"{k} {v}" for k, v in result["subjects"].items()))
    print(f"{result['compressed']}/{result['images']} images compressed, "
          f"{result['image_bytes']/1e6:.2f} MB media, {result['missing']} missing")
    print(f"{result['concepts']} concepts linked, {result['chapters']} chapters matched, "
          f"{result['unsorted']} unsorted")
    print(f"Pack {args.output.stat().st_size/1e6:.2f} MB: {args.output}")


if __name__ == "__main__":
    main()
