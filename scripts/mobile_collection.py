"""Create a private, full-quality study pack without the Anki tutorial decks."""
import argparse
import html
import json
from pathlib import Path
import re
import zipfile

from pack_anking import IMAGE

TUTORIAL = re.compile(r'(?:^|::)(?:instructions|getting started(?: with anki)?)(?:$|::)',re.I)


def clean(cards, decks, chapters, terms, manifest):
    removed = set(manifest.get('retired', []))
    for key,deck in list(decks.items()):
        if TUTORIAL.search(deck['name'].strip()):
            removed.update(deck['ids'])
            del decks[key]
    for i in removed:
        # A reserved slot keeps every other index, saved pin and rating stable.
        cards[i] = dict(id=i,retired=True,fields={'Text':''},cloze=1,subject='unsorted',
                        chapter='unsorted',topic='',tags=[])
        manifest.get('reviews',{}).pop(str(i),None)
    for index in (chapters,terms):
        for k,ids in index.items():
            index[k] = [i for i in ids if i not in removed]
    chapters['unsorted'] = sorted(set(chapters.get('unsorted',[])) | removed)
    manifest.update(decks=len(decks),retired=sorted(removed),unsorted=len(chapters['unsorted']),
                    images=0, image_bytes=0)
    return len(cards)-len(removed)


def media_refs(c):
    for value in c['fields'].values():
        for match in IMAGE.finditer(value):
            key=html.unescape(next(v for v in match.groups()[1:] if v is not None))
            if key:
                yield key


def build(source, output):
    with zipfile.ZipFile(source) as z:
        data = {k: json.loads(z.read(k+'.json'))
                for k in ('manifest', 'cards', 'decks', 'by_chapter', 'by_name')}
        manifest = data['manifest']
        total = clean(data['cards'], data['decks'], data['by_chapter'], data['by_name'], manifest)
        needed = {key for c in data['cards'] for key in media_refs(c)}
        with zipfile.ZipFile(output, 'x') as archive:
            for item in z.infolist():
                if not item.filename.startswith('media/') or item.filename[6:] not in needed:
                    continue
                archive.writestr(item.filename, z.read(item), compress_type=zipfile.ZIP_STORED)
                manifest['image_bytes'] += item.file_size
                manifest['images'] += 1
                needed.remove(item.filename[6:])
            if needed:
                raise ValueError('Missing referenced illustration.')
            for name, obj in data.items():
                archive.writestr(name+'.json', json.dumps(obj, ensure_ascii=False, separators=(',', ':')),
                                 compress_type=zipfile.ZIP_DEFLATED)
    print(f"{total:,} cards, {manifest['decks']} decks, {manifest['images']:,} images.")


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    opts = parser.parse_args()
    build(opts.source, opts.output)
