#!/usr/bin/env python3
"""Rebuild the sheet from aptitude data plus the unique page chrome.

The 72 maîtrises were the same markup pasted with new names. They are data.
Column headers, possessions, the journal and Rilie stay as partials because
each one is laid out by hand. Re-run with --extract after editing the
original preview; a plain run only re-renders index.html.
"""

import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = Path("/home/ubuntu/drd-sheet/preview/index.html")
DATA = ROOT / "data" / "aptitudes.json"
PARTIALS = ROOT / "partials"

POPOUT_STYLE = (
    "color: #4d3000; position: absolute;text-align: left; font-size: 9px; "
    "font-weight: bold; width: 122px;min-height: 80px; left: 0px; "
    "border-bottom-left-radius: 50%; border-bottom-right-radius: 50%;"
)
MA_BOX_STYLE = (
    "font-size: 8px; position: absolute; left: 65px; top: 0px; background: #000000; "
    "color: #ffebc6; box-shadow: 0px 0px 5px 1px #d6bf93 inset; "
)
PIP_STYLE = "margin-left: -20px; background: #000000; color: #ffebc6; border-bottom-right-radius: 0%; border-top-right-radius: 0%;"
SPEC_INPUT_STYLE = "font-size: 11px; height: 25px; width: 25px; margin-top: 0px;"
DICE_TITLE = (
    "Dés POSITIFS lancés en plus des 5 Dés de base, y seront soustraits les MAUX liés aux Attributs connectés à cette Aptitude.\n"
    "            Aussi, au 3ème, 6ème, 10ème et 15ème Dés de Maîtrise (similaire à l'échelle des Dés et des MODs), on devra s'ajouter 1 Dé dans 1 autre Maîtrise issues de la même Aptitude.\n"
    "            Enfin entre chaque après le 1er, c'est à dire au 2ème, 4-5ème, 7-8-9ème et 11-12-13-14ème Dés de Maitrise, on peut aussi s'ajouter 1 Dé dans une des nombreuses spécialités de la même Maîtrise."
)
CHECK_TITLE = (
    "Révéler ou Oublier une Maîtrise Symbolique Majeure (+2 Marques d'Avance), Mineure (+1), Culturelle (+1), "
    "Tribale (+2), Familliale (+3), Passionée (+1) ou encore simplement à travers le travail on l'intérêt"
)


def esc(text):
    return html.escape(text or "", quote=True)


def parse_options(select_html):
    options = []
    for m in re.finditer(r"<option([^>]*)>(.*?)</option>", select_html, re.S):
        attrs, label = m.group(1), m.group(2)
        value = re.search(r'value="([^"]*)"', attrs)
        options.append({
            "value": value.group(1) if value else "",
            "label": label.strip(),
            "disabled": "disabled" in attrs,
            "selected": "selected" in attrs,
            "style": (re.search(r'style="([^"]*)"', attrs) or [None, ""])[1],
        })
    return options


def parse_mastery(chunk):
    check = re.search(r'<input type="checkbox" name="(attr_[^"]*MtrCheck_[^"]*)" value="1" title="([^"]*)"', chunk)
    dice = None
    for candidate in re.finditer(r"<input([^>]*?)>", chunk, re.S):
        attrs = candidate.group(1)
        name = re.search(r'name="(attr_[^"]*_Maitrise_\d+)"', attrs)
        if not name or "Faculté" in name.group(1) or "MtrCheck" in name.group(1):
            continue
        klass = re.search(r'class="(sheet-[^"]+)"', attrs)
        title = re.search(r'title="([^"]*)"', attrs, re.S)
        dice = (klass.group(1) if klass else "sheet-Ardtot", name.group(1), title.group(1) if title else "")
        break
    roll = re.search(
        r'<button title="([^"]*)" class="(sheet-[^"]+)" type="roll" name="(roll_[^"]+)"[^>]*>(.*?)</button>',
        chunk,
        re.S,
    )
    selects = list(re.finditer(r"<select([^>]*)>(.*?)</select>", chunk, re.S))
    pips = list(re.finditer(
        r'<input type="hidden" name="(attr_[^"]+)" class="sheet-Marques_Cycle" value="0"\s*/>\s*'
        r'<button type="action" name="(act_[^"]+)"[^>]*class="sheet-Marques_Cycle" title="([^"]*)">([^<]*)</button>'
        r'(.*?)</span>',
        chunk,
        re.S,
    ))
    specs = []
    for spec in re.finditer(r'<div align="([^"]+)"([^>]*)>(.*?)</div>', chunk, re.S):
        align = spec.group(1)
        if align.lower() not in ("left", "right"):
            continue
        inner = spec.group(3)
        field = re.search(r'name="(attr_[^"]+)"', inner)
        if not field or "Facult" not in field.group(1):
            continue
        title = re.search(r'title="([^"]*)"', spec.group(2), re.S)
        text = re.sub(r"<input[^>]*>", "", inner, flags=re.S)
        text = re.sub(r"\s+", " ", text).strip()
        cut = inner.lower().find("<input")
        before = re.sub(r"<[^>]+>", "", inner[:cut] if cut >= 0 else "")
        specs.append({
            "align": align,
            "title": title.group(1) if title else "",
            "label": text,
            "name": field.group(1),
            "inputFirst": not before.strip(),
        })
    popout = re.search(r'<div([^>]*class="sheet-PopOut_M"[^>]*)>', chunk)
    pop_name = ""
    if popout:
        named = re.search(r'name="([^"]+)"', popout.group(1))
        pop_name = named.group(1) if named else ""
    all_faces = re.findall(
        r'class="sheet-Marques_Cycle_([0-5])"[^>]*>(.*?)</span>',
        chunk,
        re.S,
    )
    face_html = [face[1] for face in all_faces]
    if not (check and dice and roll and len(selects) >= 2 and len(pips) >= 2 and specs and len(face_html) >= 12):
        return None
    cycles = []
    for i, pip in enumerate(pips[:2]):
        cycles.append({
            "attr": pip.group(1),
            "button": pip.group(2),
            "title": pip.group(3),
            "label": pip.group(4).strip(),
            "faces": face_html[i * 6:(i + 1) * 6],
        })
    parsed_selects = []
    for sel in selects[:2]:
        name = re.search(r'name="([^"]+)"', sel.group(1))
        margin = re.search(r"margin-bottom:\s*([^;\"]+)", sel.group(1))
        parsed_selects.append({
            "name": name.group(1) if name else "",
            "margin": margin.group(1).strip() if margin else "-10px",
            "options": parse_options(sel.group(2)),
        })
    return {
        "check": check.group(1),
        "checkTitle": check.group(2),
        "diceClass": dice[0],
        "diceName": dice[1],
        "diceTitle": dice[2],
        "rollTitle": roll.group(1),
        "rollClass": roll.group(2),
        "rollName": roll.group(3),
        "rollLabel": re.sub(r"\s+", " ", roll.group(4)).strip(),
        "selects": parsed_selects,
        "popout": pop_name,
        "cycles": cycles,
        "specs": specs,
    }


def render_options(options):
    parts = []
    for opt in options:
        bits = []
        if opt["style"]:
            bits.append(f'style="{esc(opt["style"])}"')
        if opt["disabled"]:
            bits.append("disabled")
        if opt["selected"]:
            bits.append("selected")
        bits.append(f'value="{esc(opt["value"])}"')
        parts.append(f"<option {' '.join(bits)}>{html.escape(opt['label'], quote=False)}</option>")
    return "\n".join(parts)


def render_cycle(cycle):
    faces = []
    for i, face in enumerate(cycle["faces"]):
        faces.append(
            f'<span class="sheet-Marques_Cycle_{i}" style="color: #674B1B; font-weight: bold;" '
            f'title="{esc(cycle["title"])}">{face}</span>'
        )
    return (
        f'<span><input type="hidden" name="{esc(cycle["attr"])}" class="sheet-Marques_Cycle" value="0" />'
        f'<button type="action" name="{esc(cycle["button"])}" style="{PIP_STYLE}" '
        f'class="sheet-Marques_Cycle" title="{esc(cycle["title"])}">{html.escape(cycle["label"], quote=False)}</button>'
        + "".join(faces)
        + "</span>"
    )


def render_spec(spec):
    field = (
        f'<input type="number" name="{esc(spec["name"])}" value="0" style="{SPEC_INPUT_STYLE}" '
        f'title="Niveaux de Faculté (Dés supplémentaires à lancer en certains cas).">'
    )
    label = html.escape(spec["label"], quote=False)
    body = f"{field} {label}" if spec["inputFirst"] else f"{label} {field}"
    title = f' title="{esc(spec["title"])}"' if spec["title"] else ""
    return f'<div align="{esc(spec["align"])}"{title}>{body}</div>'


def render_mastery(m):
    selects = []
    for sel in m["selects"]:
        selects.append(
            f'<select name="{esc(sel["name"])}" style="font-weight:bold; width: 85px; height: 25px; '
            f'font-size: 8px; border-radius: 10%; text-align: center; margin-bottom: {esc(sel["margin"])};">'
            f"{render_options(sel['options'])}</select>"
        )
    return f'''<div><input type="checkbox" name="{esc(m["check"])}" value="1" title="{esc(m["checkTitle"])}"/>
<span class="sheet-maitrise_check">
<div align="left" class="sheet-maitrise_Pop">
<div align="left">
<input class="{esc(m["diceClass"])}" type="number" name="{esc(m["diceName"])}" value="0" title="{esc(m["diceTitle"])}">
<button title="{esc(m["rollTitle"])}" class="{esc(m["rollClass"])}" type="roll" name="{esc(m["rollName"])}" disabled="true" style="opacity:1; margin-right: -20px;" value="">{html.escape(m["rollLabel"], quote=False)}</button>
</div>
</div>
<div class="sheet-PopOut_M" name="{esc(m["popout"])}" style="{POPOUT_STYLE}">
<div class="two-grid" style="position:relative; top: 5px;">
<div align="center" style="{MA_BOX_STYLE}"> Maîtrise<br>{"".join(selects)}</div>
{render_cycle(m["cycles"][0])}
{render_cycle(m["cycles"][1])}
<br><span align="center">SPÉCIALITÉS</span>
{"".join(render_spec(spec) for spec in m["specs"])}
</div>
</div>
</span>
</div>
'''


def split_tail(chunk):
    closers = list(re.finditer(r"</div>\s*</div>\s*</span>\s*</div>", chunk))
    if not closers:
        return chunk, ""
    cut = closers[-1].end()
    return chunk[:cut], chunk[cut:]


def extract(html_text):
    buttons = [m.start() for m in re.finditer(r'class="sheet-APT\d"', html_text)]
    if len(buttons) != 8:
        raise SystemExit(f"expected 8 aptitude columns, found {len(buttons)}")
    page2 = html_text.find('<div class="sheet-Page2"')
    grid2 = html_text.find('class="fourAPT-grid" style="position: relative; top: 80px;"')
    # Include the opening tag of each grid in the chrome around the columns.
    grid2_tag = html_text.rfind("<div", 0, grid2)
    columns = []
    bounds = buttons + [page2]
    for i, start in enumerate(buttons):
        end = bounds[i + 1]
        if i == 3:
            end = grid2_tag
        slice_ = html_text[start:end]
        mastery_at = [m.start() for m in re.finditer(r'<div><input type="checkbox" name="attr_[^"]*MtrCheck_', slice_)]
        if not mastery_at:
            raise SystemExit(f"column {i} has no maîtrises")
        header = slice_[: mastery_at[0]]
        raws = []
        for j, at in enumerate(mastery_at):
            nxt = mastery_at[j + 1] if j + 1 < len(mastery_at) else len(slice_)
            raws.append(slice_[at:nxt])
        masteries = []
        tail = ""
        for j, raw in enumerate(raws):
            body, extra = split_tail(raw)
            parsed = parse_mastery(body)
            if parsed is None:
                masteries.append({"raw": body})
            else:
                masteries.append(parsed)
            if j == len(raws) - 1:
                tail = extra
        columns.append({"header": header, "tail": tail, "masteries": masteries})
    before = html_text[: buttons[0]]
    between = html_text[grid2_tag: buttons[4]]
    after = html_text[page2:]
    after = after.replace(
        'style="content: url(https://i.imgur.com/XjYB1BV.jpg);',
        'class="sheet-rilie-plate-b" style="content: url(https://i.imgur.com/XjYB1BV.jpg);',
    )
    return before, between, after, columns


def render_columns(columns):
    out = []
    for col in columns:
        parts = [col["header"]]
        for mastery in col["masteries"]:
            parts.append(mastery["raw"] if "raw" in mastery else render_mastery(mastery))
        parts.append(col["tail"])
        out.append("".join(parts))
    return out


def page(before, between, after, rendered):
    scripts = """
<script src="js/state.js"></script>
<script src="js/formula.js"></script>
<script src="js/rules.js"></script>
<script src="js/tabs.js"></script>
<script src="js/images.js"></script>
<script src="js/persist.js"></script>
<script src="js/main.js"></script>
"""
    body = before + "".join(rendered[:4]) + between + "".join(rendered[4:]) + after
    body = body.replace('<link rel="stylesheet" href="shot.css">', '<link rel="stylesheet" href="shot.css">\n<link rel="stylesheet" href="v2.css">')
    body = re.sub(r"<script src=\"shim\.js\"></script>", scripts, body)
    return body


def main():
    extract_now = "--extract" in sys.argv or not DATA.exists()
    if extract_now:
        html_text = SRC.read_text(encoding="utf-8", errors="replace")
        before, between, after, columns = extract(html_text)
        PARTIALS.mkdir(parents=True, exist_ok=True)
        (PARTIALS / "before.html").write_text(before, encoding="utf-8")
        (PARTIALS / "between.html").write_text(between, encoding="utf-8")
        (PARTIALS / "after.html").write_text(after, encoding="utf-8")
        DATA.write_text(json.dumps(columns, ensure_ascii=False, indent=1), encoding="utf-8")
        raw = sum(1 for c in columns for m in c["masteries"] if "raw" in m)
        parsed = sum(1 for c in columns for m in c["masteries"] if "raw" not in m)
        print(f"extracted parsed={parsed} raw={raw}")
    else:
        before = (PARTIALS / "before.html").read_text(encoding="utf-8")
        between = (PARTIALS / "between.html").read_text(encoding="utf-8")
        after = (PARTIALS / "after.html").read_text(encoding="utf-8")
        columns = json.loads(DATA.read_text(encoding="utf-8"))
    rendered = render_columns(columns)
    html_out = page(before, between, after, rendered)
    (ROOT / "index.html").write_text(html_out, encoding="utf-8")
    print("wrote", ROOT / "index.html", "bytes", len(html_out))


if __name__ == "__main__":
    main()
