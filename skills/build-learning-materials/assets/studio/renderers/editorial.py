"""Presentation only: the subject, questions and artwork belong to the course."""
from html import escape

PROFILES = {'technical': '기술 교재', 'certification': '자격 학습', 'paper': '논문 읽기'}
PAGES = [('index', '교재'), ('labs', '실습'), ('quiz', '퀴즈'), ('review', '복습')]


def navigation(page):
    links = []
    for slug, label in PAGES:
        active = ' aria-current="page"' if slug == page else ''
        links.append(f'<a href="{slug}.html"{active}>{label}</a>')
    return ''.join(links)


def cover(lesson, asset_url):
    meta = lesson.get('cover', {})
    blocks = lesson['blocks']
    intro = f'<p>{escape(meta["question"])}</p>' if meta.get('question') else ''
    start = ''
    if blocks:
        start = f'<a class="start" href="#{escape(blocks[0]["id"], quote=True)}">첫 장 읽기 <span aria-hidden="true">↗</span></a>'
    if meta.get('image'):
        plate = f'<img class="plate" src="{asset_url(meta["image"])}" alt="{escape(meta["alt"], quote=True)}">'
    elif blocks:
        items = ''.join(f'<li><a href="#{escape(b["id"], quote=True)}">{escape(b["title"])}</a></li>' for b in blocks[:3])
        plate = f'<div class="itinerary"><strong>읽는 순서</strong><ol>{items}</ol></div>'
    else:
        plate = ''
    return (f'<section class="cover" aria-labelledby="cover-title"><div class="cover-inner"><div>'
            f'<small class="kicker">FIELD NOTES　/　{PROFILES[lesson["profile"]]}</small>'
            f'<h1 id="cover-title">{escape(lesson["title"])}</h1>{intro}{start}</div>{plate}</div></section>')
