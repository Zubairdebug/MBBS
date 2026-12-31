"""Build a private, append-only study pack from all populated Anki decks.

Use --base private/anking_pack.mbbs on the first expansion. Use the latest
expanded pack as --base for subsequent refreshes. Never overwrite the base.
"""
import argparse
import html
import json
import os
import re
import sqlite3
import tempfile
import zipfile
from collections import Counter, defaultdict
from contextlib import closing
from datetime import date, datetime, timezone
from pathlib import Path

import pack_anking as core


def face_key(text, ordinal):
    # Legacy packs store the output image filename after optional WebP conversion.
    def src(match):
        name = html.unescape(next(v for v in match.groups()[1:] if v is not None))
        return match[1] + '"' + core.unquote(name).removesuffix('.webp') + '"'
    return core.IMAGE.sub(src, text), ordinal


def align(previous, rows):
    """Never infer identity from import order. Refuse ambiguous or missing cards."""
    by_face = defaultdict(list)
    by_source = {}
    for row in rows:
        by_face[face_key(row['fields']['Text'], row['cloze'])].append(row)
        by_source[row['source']] = row
    if len(by_source) != len(rows):
        raise ValueError('Duplicate source identity in Anki.')
    result = []
    for i, old in enumerate(previous):
        if old['id'] != i:
            raise ValueError('Non-contiguous base pack.')
        if old.get('source'):
            match = by_source.get(old['source'])
        else:
            candidates = by_face[face_key(old['fields']['Text'], old['cloze'])]
            match = candidates[0] if len(candidates) == 1 else None
        if not match or match.get('id') is not None:
            raise ValueError(f'Cannot safely identify previous card {i}. Base pack left untouched.')
        match['id'] = i
        result.append(match)
    for row in rows:
        if 'id' not in row:
            row['id'] = len(result)
            result.append(row)
    return result


def to_day(ts):
    return (datetime.fromtimestamp(ts).date() - date(1970, 1, 1)).days


def prior_review(created, kind, due, interval, reps, lapses):
    if not reps:
        return None
    timed = due >= 100000000
    return dict(due=to_day(due) if timed else created + due,
                at=due * 1000 if timed else 0, ivl=max(1, interval),
                learning=kind in (1, 3), reps=reps, lapses=lapses)


def unpack_fields(columns, raw):
    values = {core.normalize(columns.get(i, '')).replace(' ', ''): v
              for i, v in enumerate(raw.split('\x1f')) if v.strip()}
    data = core.read_fields(columns, raw)
    for key in ('backextra', 'deepdive', 'sketchyextra', 'bootcamp', 'ome'):
        if key in values:
            data['Extra'] = '<br>'.join(filter(None, [data.get('Extra'), values[key]]))
    masks = []
    if not data.get('Text'):
        if 'cloze' in values:
            data['Text'] = values['cloze']
        elif 'image' in values and 'i0' in values:
            data['Text'] = values.get('header', '') + '<br>' + values['image']
            masks = [list(map(int, r)) for r in re.findall(
                r'\[\[rect\d+::(\d+),(\d+),(\d+),(\d+)\]\]', values['i0'])]
            if not masks:
                raise ValueError('Unsupported image occlusion. Check the source before replacing the pack.')
        else:
            front = values.get('prompt') or values.get('front')
            back = values.get('answer') or values.get('back')
            if not front or not back:
                raise ValueError('Unsupported note type. No cards were dropped.')
            data['Text'] = front + '<br>{{c1::' + back + '}}'
    return data, masks


def collect(db):
    tables = {t[0] for t in db.execute("select name from sqlite_master where type='table'")}
    models = core.fields_by_model(db, tables)
    if 'decks' in tables:
        decks = {d: name.replace('\x1f', '::') for d, name in db.execute('select id,name from decks')}
    else:
        decks = {int(d): v['name'] for d,v in json.loads(db.execute('select decks from col').fetchone()[0]).items()}
    created = to_day(db.execute('select crt from col').fetchone()[0])
    chapters = core.registry()
    tokens = defaultdict(list)
    for i, c in enumerate(chapters):
        for word in c['terms']:
            tokens[word].append(i)
    rows = []
    sql = """select c.id,n.guid,n.mid,n.tags,n.flds,c.ord,
             case when c.odid then c.odid else c.did end,
             c.type,case when c.odid then c.odue else c.due end,
             c.ivl,c.reps,c.lapses,c.queue
             from cards c join notes n on c.nid=n.id order by n.id,c.ord"""
    for cid,guid,mid,tags,raw,ordinal,did,kind,due,ivl,reps,lapses,queue in db.execute(sql):
        fields, masks = unpack_fields(models[mid], raw)
        tags = tags.split()
        deck = decks[did]
        mapped = core.classify(tags, chapters, {'all'}, tokens)
        subject, chapter, topic = mapped or ('unsorted', 'unsorted', deck.split('::')[-1])
        if subject == 'unsorted' and 'anatomy' in deck.lower():
            subject = 'anatomy'
        row = dict(source=str(cid)+'/'+guid+'/'+str(ordinal), fields=fields, cloze=ordinal+1,
                   subject=subject, chapter=chapter, topic=topic, tags=tags, deck=str(did))
        if masks:
            row['masks'] = masks
        elif ordinal+1 not in {int(v) for v in core.CLOZE.findall(fields['Text'])}:
            row['missingCloze'] = True
        if queue == -1:
            row['suspended'] = True
        if reps:
            row['review'] = prior_review(created,kind,due,ivl,reps,lapses)
        rows.append(row)
    if not rows or len(rows) != db.execute('select count(*) from cards').fetchone()[0]:
        raise ValueError('Incomplete Anki collection.')
    return rows, decks


class CollectionMedia(core.Media):
    """Reuse existing compressed illustrations. Copy new assets without transcoding."""
    def __init__(self, archive, read, base):
        super().__init__(archive, read)
        self.base = base

    def pack(self, name):
        key = core.unquote(name)
        if not key or re.search(r'[/\\:\x00]', key) or key in ('.', '..'):
            return ''
        for candidate in (key, key + '.webp'):
            path = 'media/' + candidate
            if path in self.base.NameToInfo and path not in self.archive.NameToInfo:
                data = self.base.read(path)
                self.archive.writestr(path, data, compress_type=zipfile.ZIP_STORED)
                self.size += len(data)
                self.compressed += int(candidate != key)
                return candidate
        return super().pack(name)


def build(db, base, archive, read):
    old = json.loads(base.read('manifest.json'))
    previous = json.loads(base.read('cards.json'))
    if old['cards'] != len(previous) or not previous:
        raise ValueError('Base pack count mismatch.')
    rows, decks = collect(db)
    cards = align(previous, rows)
    print(f'Kept all {len(previous):,} previous IDs, appended {len(rows)-len(previous):,}.', flush=True)
    del previous
    chapters, groups, subjects, reviews = defaultdict(list), {}, Counter(), {}
    concepts = core.Concepts()
    media = CollectionMedia(archive, read, base)
    for c in cards:
        idx = c['id']
        if 'review' in c:
            reviews[str(idx)] = c.pop('review')
        group = groups.setdefault(c['deck'], dict(name=decks[int(c['deck'])], ids=[]))
        group['ids'].append(idx)
        fields = c['fields']
        sentence, answers = core.cloze_text(fields['Text'])
        concepts.add(idx, concepts.find(sentence), answers.get(c['cloze'], ''))
        c['fields'] = {k: core.IMAGE.sub(media.replace, v) for k,v in fields.items()}
        chapters[c['chapter']].append(idx)
        subjects[c['subject']] += 1
        if (idx+1) % 5000 == 0:
            print(f'{idx+1:,} cards, {len(media.names):,} illustrations checked', flush=True)
    names = concepts.index()
    manifest = dict(version=1, built=datetime.now(timezone.utc).isoformat(),
                    identity=old.get('identity') or dict(built=old['built'], cards=old['cards']),
                    parent=dict(built=old['built'], cards=old['cards']),
                    subjects=subjects, cards=len(cards), images=len(archive.filelist),
                    compressed=media.compressed, image_bytes=media.size, missing=media.missing,
                    concepts=len(names), chapters=len(set(chapters)-{'unsorted'}),
                    unsorted=len(chapters['unsorted']), decks=len(groups), reviews=reviews)
    for key,data in [('manifest',manifest),('cards',cards),('by_name',names),
                     ('by_chapter',chapters),('decks',groups)]:
        archive.writestr(key+'.json',json.dumps(data,ensure_ascii=False,separators=(',',':')),
                         compress_type=zipfile.ZIP_DEFLATED)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input',type=Path)
    parser.add_argument('--profile')
    parser.add_argument('--base',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True)
    args = parser.parse_args()
    if args.output.suffix != '.mbbs' or args.output.exists():
        parser.error('Choose an unused .mbbs output file. Keep the previous pack as a backup.')
    source = args.input or core.profile_path(args.profile)
    core.Image = None
    with tempfile.TemporaryDirectory() as tmp, core.collection(source,Path(tmp)) as (path,read):
        with closing(sqlite3.connect(path)) as db, zipfile.ZipFile(args.base) as base:
            db.create_collation('unicase',lambda a,b: (a.lower()>b.lower())-(a.lower()<b.lower()))
            db.execute('pragma query_only=on')
            db.execute('pragma trusted_schema=off')
            with tempfile.NamedTemporaryFile(dir=args.output.parent,suffix='.mbbs.tmp',delete=False) as f:
                staging = Path(f.name)
            try:
                with zipfile.ZipFile(staging,'w') as output:
                    info = build(db,base,output,read)
                if args.output.exists():
                    raise ValueError('Output already exists.')
                os.rename(staging,args.output)
            finally:
                staging.unlink(missing_ok=True)
    print(f"{info['cards']:,} cards in {info['decks']} decks, {len(info['reviews'])} reviews, "
          f"{info['images']:,} images, {info['missing']} missing images.")


if __name__ == '__main__':
    main()
