#!/usr/bin/env python3
"""Convert an osu!mania .osu file to the site's chart JSON.

    python3 tools/osu2json.py map.osu assets/yume.chart.json [shift_ms]

Notes are [ms, lane] or [ms, lane, endMs]; keys come from CircleSize.
Break periods ("2,start,end" in [Events]) become "breaks": [[start, end], ...].
shift_ms moves everything (use it when the .osz audio is offset from the site's mp3).
"""
import json, sys


def convert(text, shift=0):
    sec, meta, diff, tps, objs, brks = None, {}, {}, [], [], []
    for raw in text.splitlines():
        l = raw.strip()
        if not l or l.startswith('//'):
            continue
        if l.startswith('[') and l.endswith(']'):
            sec = l[1:-1]
            continue
        if sec in ('Metadata', 'Difficulty') and ':' in l:
            k, v = l.split(':', 1)
            (meta if sec == 'Metadata' else diff)[k.strip()] = v.strip()
        elif sec == 'Events':
            p = l.split(',')
            if p[0] in ('2', 'Break') and len(p) >= 3:
                brks.append([int(p[1]) + shift, int(p[2]) + shift])
        elif sec == 'TimingPoints':
            p = l.split(',')
            if len(p) >= 2 and (len(p) < 7 or p[6] == '1'):     # red (uninherited) lines only
                tps.append({'t': round(float(p[0])) + shift, 'bpm': round(60000 / float(p[1]), 3)})
        elif sec == 'HitObjects':
            p = l.split(',')
            if len(p) < 5:
                continue
            try:
                x, t, ty = int(p[0]), int(p[2]), int(p[3])
            except ValueError:
                continue
            if ty & 128:
                try:
                    end = int(p[5].split(':')[0])
                except (IndexError, ValueError):
                    continue                                   # truncated line
                objs.append([t + shift, x, end + shift])
            elif ty & 1:
                objs.append([t + shift, x])
    keys = int(float(diff.get('CircleSize', 4)))
    notes = sorted(([o[0], min(keys - 1, o[1] * keys // 512)] + o[2:] for o in objs), key=lambda n: (n[0], n[1]))
    return {'version': 1, 'title': meta.get('TitleUnicode') or meta.get('Title', ''), 'artist': meta.get('Artist', ''),
            'keys': keys, 'audio': 'assets/yume.mp3', 'bpm': tps or [{'t': 0, 'bpm': 120}], 'breaks': brks, 'notes': notes}


if __name__ == '__main__':
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    c = convert(open(sys.argv[1], encoding='utf-8-sig').read(), int(sys.argv[3]) if len(sys.argv) > 3 else 0)
    json.dump(c, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False)
    n = c['notes']
    print(f"{c['keys']}K, {len(n)} notes ({sum(len(x) > 2 for x in n)} long), last note at {n[-1][0]/1000:.1f}s, bpm points {len(c['bpm'])}, breaks {c['breaks']}")
