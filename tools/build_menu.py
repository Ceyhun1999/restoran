#!/usr/bin/env python3
"""Собирает разделы меню из data/menu.txt и фото из data/menu-photos.txt в menu.html
(между метками MENU-NAV, MENU-LIST и MENU-CREDITS). Затем из menu.html целиком делает menu-list.html:
то же меню списком без фото. menu-list.html вручную не править.
Запуск из корня проекта: python3 tools/build_menu.py. Сторонние библиотеки не нужны."""
import html, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIST_ONLY = {'wine', 'spirits'}  # бутылки: список без фото, остальные разделы — карточки


def parse(text):
    cats = []
    for n, raw in enumerate(text.splitlines(), 1):
        line = raw.split('//')[0].strip()
        if not line or line.startswith('#'):
            continue
        if line.startswith('=='):
            slug, title = (x.strip() for x in line[2:].split('|'))
            cats.append({'id': slug, 'title': title, 'groups': [{'title': '', 'items': []}]})
        elif line.startswith('--'):
            cats[-1]['groups'].append({'title': line[2:].strip(), 'items': []})
        else:
            parts = [x.strip() for x in line.lstrip('? ').split('|')]
            try:
                options = [tuple(x.strip() for x in o.split('=')) for o in parts[1].split(';')]
                options = [(size, int(price)) for size, price in options]
            except (IndexError, ValueError):
                sys.exit(f'data/menu.txt, строка {n}: нужна запись «Название | порция = цена | состав»\n  {raw}')
            cats[-1]['groups'][-1]['items'].append(
                {'name': parts[0], 'options': options, 'note': parts[2] if len(parts) > 2 else ''})
    for c in cats:
        c['groups'] = [g for g in c['groups'] if g['items']]
    return cats


def parse_photos(text):
    """раздел | Название | адрес фото | автор | лицензия | страница источника"""
    photos = {}
    for line in text.splitlines():
        if line.strip() and not line.startswith('#'):
            cat, name, url, author, licence, page = (x.strip() for x in line.split(' | '))
            photos[cat, name] = {'url': url, 'author': author, 'licence': licence, 'page': page}
    return photos


def esc(text):
    text = html.escape(text, quote=False)
    text = re.sub(r'(\d) (г|л|мл|шт\.|шарик|лет|звезды|звёзд)(?=\W|$)', r'\1&nbsp;\2', text)
    return re.sub(r'(?<![\wа-яё])(и|с|в|к|из|на|по|под|без|или) ', r'\1&nbsp;', text, flags=re.I)


def price(value):
    return f'{value:,}'.replace(',', '&nbsp;') + '&nbsp;₽'


def options_html(item):
    return ''.join(f'<p class="dish__option"><span class="dish__size">{esc(s)}</span> <span class="dish__price">{price(p)}</span></p>'
                   for s, p in item['options'])


def row(item):
    note = f'<p class="dish__note">{esc(item["note"])}</p>' if item['note'] else ''
    return (f'              <li class="dish"><div class="dish__text"><p class="dish__name">{esc(item["name"])}</p>{note}</div>'
            f'<div class="dish__options">{options_html(item)}</div></li>\n')


def card(item, photo):
    note = f'<p class="dish__note">{esc(item["note"])}</p>' if item['note'] else ''
    img = (f'<img src="{html.escape(photo["url"])}" width="640" height="480" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
           if photo else '')
    return (f'              <li class="dish-card"><div class="dish-card__photo">{img}</div>'
            f'<div class="dish-card__body"><p class="dish__name">{esc(item["name"])}</p>{note}'
            f'<div class="dish__options">{options_html(item)}</div></div></li>\n')


def render(cats, photos, list_only=LIST_ONLY):
    nav = ''.join(f'          <li><a href="#{c["id"]}">{esc(c["title"])}</a></li>\n' for c in cats)
    out, used = [], []
    for c in cats:
        cards = c['id'] not in list_only
        out.append(f'        <section class="dishes" id="{c["id"]}" aria-labelledby="{c["id"]}-title">\n'
                   f'          <h2 class="dishes__title" id="{c["id"]}-title">{esc(c["title"])}</h2>\n')
        if c['id'] == 'wine':
            out.append('          <p class="dishes__note">Алкоголь подаём гостям старше 18&nbsp;лет.</p>\n')
        for g in c['groups']:
            out.append('          <div class="dishes__group">\n')
            if g['title']:
                out.append(f'            <h3 class="dishes__sub">{esc(g["title"])}</h3>\n')
            out.append(f'            <ul class="{"dishes__cards" if cards else "dishes__list"}">\n')
            for i in g['items']:
                photo = photos.get((c['id'], i['name']))
                if cards and photo:
                    used.append((i['name'], photo))
                out.append(card(i, photo) if cards else row(i))
            out.append('            </ul>\n          </div>\n')
        out.append('        </section>\n')
    credits = ''.join(f'          <li>{esc(n)}: <a href="{html.escape(p["page"])}" target="_blank" rel="noopener">'
                      f'{html.escape(p["author"] or "автор не указан")}</a>, {html.escape(p["licence"])}</li>\n' for n, p in used)
    return nav, ''.join(out), credits


def swap(text, pattern, new):
    text, n = re.subn(pattern, lambda m: new, text, flags=re.S)
    if n != 1:
        sys.exit(f'menu-list.html: ожидалось одно совпадение, найдено {n}: {pattern}')
    return text


def list_page(text, cats):
    """Вариант меню без фото: та же страница, все разделы списком."""
    body = render(cats, {}, {c['id'] for c in cats})[1]
    text = swap(text, r'(?<=<!-- MENU-LIST -->\n).*?(?=[ \t]*<!-- /MENU-LIST -->)', body)
    text = swap(text, r'\n *<details class="menu-page__credits">.*?</details>', '')
    text = swap(text, r'  <link rel="preconnect" href="https://live[^\n]*\n  <link rel="preconnect" href="https://upload[^\n]*\n',
                '  <link rel="canonical" href="menu.html">\n')
    text = swap(text, r'<a href="menu.html" aria-current="page">С&nbsp;фото</a>', '<a href="menu.html">С&nbsp;фото</a>')
    return swap(text, r'<a href="menu-list.html">', '<a href="menu-list.html" aria-current="page">')


def main():
    cats = parse((ROOT / 'data/menu.txt').read_text(encoding='utf-8'))
    photos = parse_photos((ROOT / 'data/menu-photos.txt').read_text(encoding='utf-8'))
    names = {(c['id'], i['name']) for c in cats for g in c['groups'] for i in g['items']}
    for key in photos.keys() - names:
        print('Фото без блюда (проверьте название):', *key)
    page = ROOT / 'menu.html'
    text = page.read_text(encoding='utf-8')
    for name, body in zip(('MENU-NAV', 'MENU-LIST', 'MENU-CREDITS'), render(cats, photos)):
        text, n = re.subn(rf'(<!-- {name} -->\n).*?([ \t]*<!-- /{name} -->)', lambda m: m[1] + body + m[2], text, flags=re.S)
        if n != 1:
            sys.exit(f'menu.html: не найдены метки {name}')
    page.write_text(text, encoding='utf-8')
    (ROOT / 'menu-list.html').write_text(list_page(text, cats), encoding='utf-8')
    print(f'Разделов: {len(cats)}, позиций: {sum(len(g["items"]) for c in cats for g in c["groups"])}')


if __name__ == '__main__':
    main()
