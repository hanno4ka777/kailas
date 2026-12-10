# Збирає index.html сайту команди з даних нижче.
# Запуск: python3 -I _src/build.py  (з кореня репозиторію)
# Статуси: ok = затверджено (зелений), work = у роботі (жовтий), idea = ідеї студії (сірий).
import html, pathlib

UPDATED = '10.12.2026'
D = 'https://drive.google.com/file/d/'
FOLDER = 'https://drive.google.com/drive/folders/15HRCrm5eZ0qT5UnVcmH-ncz5YMpFqWAO'
SHEET_CONTRACTOR = 'https://docs.google.com/spreadsheets/d/1tAT18EJx1SpD5Q5FomvkJ9CqmSHT5Pxg8N9E6ul9I94/edit'
SHEET_EQUIP = 'https://docs.google.com/spreadsheets/d/1gpRoyc_QMfDpH1A_kFPsWSUUQVk7SwW3SHlxOQdrl8Y/edit'

F = {  # файли на Drive
 'album': ('1ch1cF9KYvmnWmCP0MqHo0TveDUOceTt4', 'Альбом креслень для підрядника', 'v2.1 · 09.12'),
 'plan': ('17eUa3pC2ivD0oFE2k09wnzS9YRWDR5h9', 'План 1 поверху за обміром', 'v3 · 09.12'),
 'measured': ('1WIRLFzPd-hak5ugqY5yCnrstMuJX6m9d', '1 поверх · що виміряно', 'v2 · 09.12'),
 'tambour': ('1Jdf9OxcCxXDrnRTQQ20nym9z3TnVTxnS', 'Тамбур · обмір', 'v6 · 09.12'),
 'bank': ('14vRgDM7RMlEDwq0eke5NspYjAQKKXcRe', 'Банківська частина · обмір', 'v1 · 09.12'),
 'tz': ('1Uf-xPfihkWLC7Kn9_op2S8qr_WFiD-82', 'ТЗ підряднику · банк і проходи', 'v1 · 09.12'),
 'paint': ('1LPLxHBvG0APfgf0t7JQmTMTredLRNEFB', 'Фарбування · завдання для підрядника', 'v0.3 · 08.12'),
 'dcode': ('1ppy7XTbxTegYQRyMuGy091RkZMiHArPb', 'Дизайн-код простору', 'v1 · 09.12'),
 'route': ('1iM162GwFHfghFRYmD9yt0oQtI2gcdtAZ', 'Маршрут покупця', 'v2.1 · 09.12'),
 'hall7': ('1a8zJGns0oWlKjcQBoglWzH_LesNkDnRc', 'Зал №7 і проріз замість мапи', 'v2 · 09.12'),
 'top3d': ('1vOD2BMfUC4lgOPqQuznZScaAL7JaefDW', '3D · поверх згори', '09.12'),
 'entry': ('1Tn9UXtNLIMLeXuGlYsGkYRz1DJdVdv5h', 'Вхідна група · усі варіанти', 'v1 · 08.12'),
 'shoe': ('13NFKr6AhHQLwVeael6Lrvi_xlPx_EjYb', 'Г-стенд взуття №5 · специфікація', 'v0.2 · 09.12'),
 'family': ('1I9ttnR1exAoRNARVW8Y4ZSTnqnu0Xfqn', 'Сімейство обладнання', 'v0.1 · 09.12'),
 'detail': ('1HvPjW30i_LufpJUpuWick72I5ZhjIaCg', 'Фірмова деталь меблів · три напрями', 'v0.1 · 09.12'),
}

def btn(key=None, label=None, href=None, kind=''):
    if key:
        fid, name, ver = F[key]
        href = f'{D}{fid}/view'
        label = label or f'PDF · {ver}'
    return f'<a class="btn {kind}" href="{href}" target="_blank" rel="noopener">{html.escape(label)}</a>'

def card(st, title, text, meta, btns=(), imgs=(), wide=False, extra=''):
    im = ''.join(f'<figure{" class=full" if s.startswith(("ab_","ph_","r6_s")) else ""}><img loading="lazy" src="img/{s}" alt="{html.escape(a)}"><figcaption>{html.escape(a)}</figcaption></figure>' for s, a in imgs)
    b = ''.join(btns)
    return f'''<article class="card {st}{' wide' if wide else ''}">
  <p class="st">{ {'ok':'Затверджено','work':'У роботі','idea':'Ідея студії'}[st] }</p>
  <h3>{title}</h3>
  <p>{text}</p>{extra}
  {('<div class="imgs">'+im+'</div>') if im else ''}
  <p class="meta">{meta}</p>
  {('<div class="btns">'+b+'</div>') if b else ''}
</article>
'''

MANIFEST = '''<blockquote class="mani"><p class="big">Рух — це лінія, яку кожен проводить по-своєму.</p>
<p>Пробіжка набережною.<br>Перший скельний прохід 5а.<br>Похід, після якого знову чуєш себе.<br>Вершина, яка розширює горизонти.<br>Вихідні за містом без плану.</p>
<p class="big">Тут твоя лінія перетинається з іншими.</p><p class="slogan">Рухайся по-своєму.</p></blockquote>'''

PALETTE = '''<div class="palette">
<div class="sw" style="background:#90C93F;color:#141414"><b>Зелений</b><span>#90C93F</span><em>лише акцент, до 10%</em></div>
<div class="sw" style="background:#fff;color:#141414;border:1px solid #D9D9D9"><b>Білий</b><span>стіни NCS S 0500-N</span><em>основа, 50–60%</em></div>
<div class="sw" style="background:#E3D5B0;color:#141414"><b>Світле дерево</b><span>«світлий дуб»</span><em>меблі, 15–20%</em></div>
<div class="sw" style="background:#3A3A3A;color:#fff"><b>Графіт</b><span>#3A3A3A</span><em>текст, графіка</em></div>
<div class="sw" style="background:#141414;color:#fff"><b>Чорний</b><span>RAL 9005 мат</span><em>метал, рейли</em></div>
</div>
<p class="small">Таблички — чорне на зеленому. Біле на зеленому і тонке зелене на білому не читаються. Червоного немає ніде.</p>'''

CAPS = '''<div class="caps"><div><b>біг і трейл</b><span>trail / run</span></div><div><b>скелі й гори</b><span>climb / mountaineering</span></div><div><b>походи й подорожі</b><span>hike / trekking / travel</span></div><div><b>місто й вихідні</b><span>city / weekend out</span></div></div>'''

OK = [
 card('ok', 'Філософія і маніфест', 'Простір сучасної культури руху. Магазин відібраного: селекція брендів і позицій на основі 10-річної експертизи в активному відпочинку.', '03.12 · Яна, Тарас', extra=MANIFEST, wide=True),
 card('ok', 'Чотири напрями й мовне правило', 'Усе, що читає покупець, — українською. Англійською лише назви напрямів і назва бренду, завжди з українським підписом.', '03.12 · замовник', extra=CAPS, wide=True),
 card('ok', 'Палітра', 'П\'ять кольорів, одна назва й один код на колір, однаково в усіх носіях і в 3D.', 'Зелений — 04.12 · палітра — 06.12 · Яна, Тарас; Діма — лайк', extra=PALETTE, wide=True),
 card('ok', 'Базові рішення по простору', 'Магазин працює під час ремонту, роботи йдуть етапами. Стіни білі або зашиті, графітових не буде. Наявне обладнання використовуємо далі. Одна каса в №1, двоє продавців. Мармур банківської частини лишаємо. Дитячої кімнати не буде.', '02.12–03.12 · замовник'),
 card('ok', 'Назва: що вже вирішено', 'X-Zone не лишаємо. Без «Кулуар» у назві. KADENS — лише робоча назва, фінальну обирає замовник після опитування.', '03.12–05.12 · Тарас, Яна'),
]

WORK = [
 card('work', 'Назва бренду', 'Яна проводить опитування (30–40 людей). Від назви залежать логотип, вивіска, домен і соцмережі.', 'Чекає: результати опитування до 15–16.12 · вирішує замовник'),
 card('work', 'Маршрут покупця', 'Тамбур → №1 → №6, одяг → №7, примірочні, лаунж і книжки → №5, взуття → каса в №1. Зали №2–№3 і №4 — відгалуження.', 'Чекає: вибір маршруту на погодженні 12.12 · вирішує замовник', [btn('route')]),
 card('work', 'Розстановка обладнання', 'Реєстр наявного обладнання (23 позиції): що лишаємо, що фарбуємо, куди ставимо.', 'Чекає: відповіді про стінові системи й виміри · погодження 12.12', [btn(href=SHEET_EQUIP, label='Таблиця обладнання')]),
 card('work', 'Вхідна група', 'Робоча позиція: правий тамбур лишаємо, двері банку зачиняємо, ліва половина тамбура стає частиною №1, у №6 — через двері Д6. Теплову завісу зараз не ставимо.', 'Чекає: несучість стін, ціна скла · вирішує замовник', [btn('entry')]),
 card('work', 'Стенд взуття в залі №5', 'Суцільний стенд буквою Г закриває чорну скляну стіну й віконце. Шість колонок: біг · трейл · підхід до скель · походи · гори · зима й дощ.', 'Чекає: групи взуття, виміри віконця й люка', [btn('shoe')], imgs=[('f1.jpg', 'Г-стенд на фото зали №5 · орієнтир, не план')]),
 card('work', 'Дизайн-код простору', 'Біле — тло, дуб — те, на що кладуть, чорний — те, що тримає, зелений — те, що веде. Один документ, за яким фарбуємо, ремонтуємо й робимо обладнання.', 'Чекає: стіни за обладнанням — білі (радимо) чи дуб', [btn('dcode')], imgs=[('f2.jpg', 'Як поєднуються матеріали · орієнтир, не план'), ('r6_module.jpg', 'Одна стінова секція: світлий дуб і чорний метал'), ('f3.jpg', 'Стіна з одягом · орієнтир, не план')], wide=True),
 card('work', '3D: як є → як буде', 'Модель першого поверху за обмірами 09.12: стіни білі, стелі лишаються. У переглядачі три варіанти: як є, як буде і модель Codex (простір без меблів, прорізи — робоча позиція). Обладнання додамо після погодження 12.12.', 'Основа для кадрів до погодження 18.12', [btn(href='3d/', label='Відкрити 3D-модель', kind='main')], imgs=[('r6_surfaces.jpg', 'Зал №6: білі стіни, чорний мармур, проходи вільні'), ('ab_6.jpg', 'Зал №6 · ліворуч як є, праворуч як буде'), ('ab_5.jpg', 'Зал №5 · зелені стіни стають білими')], wide=True),
 card('work', 'Стіни: прорізи й демонтаж', 'Прибираємо нішу з мапою між №6 і №7 (1900 мм), виступ 2940 × 745 біля мапи в №6, робимо прохід №5 ↔ №1. Подіум у №7 лишаємо.', 'Рішення студії, чекає замовника · умова старту — несучість стін (інженер)', imgs=[('map_before.jpg', 'Ніша з мапою зараз'), ('map_after.jpg', 'Після прорізу · орієнтир')], wide=True),
 card('work', 'Фарбування банківської частини', 'Зелені стіни банку перефарбовуємо в білий. На фото — що дає сама лише фарба.', 'Завдання малярам готове', [btn('paint')], imgs=[('ph_9621.jpg', 'Зал №5 · зараз і після фарбування'), ('ph_9617.jpg', 'Прохід до залу з вітринами'), ('ph_9622.jpg', 'Чорна скляна стіна · тут стане стенд взуття'), ('ph_9624.jpg', 'Колона, двері, чорна скляна стіна')], wide=True),
 card('work', 'Підрядник: роботи, ТЗ і кошторис', 'Що підрядник може робити вже зараз: демонтаж проходів і фарбування вільних стін. Орієнтовно: почати — близько 50 тис. грн, усе — близько 183 тис. грн (наш розрахунок, не кошторис підрядника).', 'Чекає: чи є підрядник, його кошторис для порівняння', [btn('tz', 'ТЗ · PDF'), btn(href=SHEET_CONTRACTOR, label='Роботи й кошторис')]),
 card('work', 'Шрифт і написи', 'Fixel — український шрифт від MacPaw, спокійно читається на табличках, бирках і в соцмережах. Шрифт самої назви — окремо, після фінальної назви.', 'Пропозиція студії 06.12 · чекає слова замовника', imgs=[('napysy.jpg', 'Приклади написів Fixel')]),
 card('work', 'Настанови бренду', 'Чернетка правил: голос, кольори, шрифт, лінія руху, таблички, бирки, соцмережі. Затверджені частини — у зеленому блоці вище.', 'Чернетка 6.1 · 06.12 · файл — у Ханни'),
]

IDEAS = [
 card('idea', 'Нове світло на треках', 'Старі панелі міняємо на чорні треки зі спотами на стіни з товаром і лінійними модулями для загального світла. Стелі лишаються.', 'Пропозиція 10.12 · ще не обговорювали', imgs=[('ab_5_light.jpg', 'Зал №5 · фіолетовим — світильники, які міняємо'), ('ab_1_light.jpg', 'Зал №1 · сітка стелі лишається')], wide=True),
 card('idea', 'Зал №7: примірочні, лаунж, події', 'На подіумі примірочні, поруч лаунж і книжки. Увечері зал працює для лекцій і кінопоказів на 20–30 людей.', 'Ідея з брифу Яни · ще не обговорювали', [btn('hall7')], imgs=[('r7_event.jpg', 'Зал №7 у режимі події · орієнтир'), ('r6_event.jpg', 'Подія в залі №6 · орієнтир')], wide=True),
 card('idea', 'Нові модулі обладнання', 'Настінна система, острівні столи, рейл, лава: світлий дуб на тонкому чорному металі. У центрі зали все нижче 1,5 м.', 'Ескіз 09.12 · після погодження 12.12', [btn('family')], imgs=[('equipment.png', 'Силуети модулів')]),
 card('idea', 'Фірмова деталь меблів', 'Три напрями, як лінія руху може жити в меблях: лінія в повітрі, пунктир, змінна лінія.', 'Ескіз 09.12', [btn('detail')]),
]

ASKS = '''<article class="ask"><p class="who">Яна · до 15–16.12</p><h3>Опитування щодо назви</h3><p>Поки назва не вирішена, логотип і вивіска стоять.</p><p class="q">Чи вкладаєтесь у 15–16.12?</p></article>
<article class="ask"><p class="who">Замовник · до 12.12</p><h3>Стінові системи й виміри обладнання</h3><p>Чи всі рейки, сірі й фанерні панелі лишаються і скільки їх у метрах; висота лав і рецепції; розміри шаф; одна чи дві Cairn.</p><p class="q">Надішліть відповіді списком.</p></article>
<article class="ask"><p class="who">Замовник · до 12.12</p><h3>Групи взуття на стенді в залі №5</h3><p>Біг · трейл · підхід до скель · походи · гори · зима й дощ.</p><p class="q">Так групуємо? 1 / 2 / 3</p></article>'''

def flist(keys):
    return ''.join(f'<li><a href="{D}{F[k][0]}/view" target="_blank" rel="noopener">{F[k][1]}</a><span>{F[k][2]}</span></li>' for k in keys)

FILES = f'''<div class="fgrid">
<div><h3 class="fh">Обміри й креслення</h3><ul class="files">{flist(['album','plan','measured','tambour','bank'])}</ul></div>
<div><h3 class="fh work">У роботі</h3><ul class="files">{flist(['route','entry','shoe','dcode','paint','tz'])}<li><a href="{SHEET_CONTRACTOR}" target="_blank" rel="noopener">Роботи й кошторис (таблиця)</a><span>10.12</span></li><li><a href="{SHEET_EQUIP}" target="_blank" rel="noopener">Обладнання (таблиця)</a><span>09.12</span></li><li><a href="{D}{F['top3d'][0]}/view" target="_blank" rel="noopener">3D · поверх згори</a><span>09.12</span></li></ul></div>
<div><h3 class="fh idea">Ідеї студії</h3><ul class="files">{flist(['hall7','family','detail'])}</ul></div>
</div>
<p><a href="{FOLDER}" target="_blank" rel="noopener">Уся папка на Google Drive →</a></p>'''

def section(id_, cls, title, sub, cards):
    return f'''<section id="{id_}" class="band {cls}"><div class="wrap">
<h2><i class="dot"></i>{title}</h2><p class="sub">{sub}</p>
<div class="cards">{''.join(cards)}</div></div></section>
'''

PAGE = f'''<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="googlebot" content="noindex,nofollow">
<title>Ребрендинг магазину · робочий простір команди</title>
<link rel="preload" href="fonts/FixelDisplay-SemiBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="top"><div class="wrap">
<p class="eyebrow">Робочий простір команди · оновлено {UPDATED}</p>
<h1>Простір сучасної культури руху</h1>
<p class="lead">Усе напрацьоване на одній сторінці, розкладене за статусом. Лише актуальні версії.</p>
<div class="legend"><span class="l ok">Затверджено</span><span class="l work">У роботі</span><span class="l idea">Ідеї студії</span></div>
<div class="road">
<span class="step done">Філософія<small>03.12</small></span>
<span class="step done">Палітра<small>06.12</small></span>
<span class="step done">Обміри<small>09.12</small></span>
<span class="step now">Погодження 1<small>12.12 · маршрут і розстановка</small></span>
<span class="step">Погодження 2<small>18.12 · 3D, оздоблення, обладнання</small></span>
<span class="step">Пакет для підрядника<small>25.12</small></span>
</div></div></header>
<nav class="toc" aria-label="Розділи"><div class="wrap">
<a href="#now" class="n-now">Від вас</a><a href="#ok" class="n-ok">Затверджено</a><a href="#work" class="n-work">У роботі</a><a href="#idea" class="n-idea">Ідеї</a><a href="3d/">3D</a><a href="#files">Файли</a>
</div></nav>
<main>
<section id="now" class="band dark"><div class="wrap">
<h2>Що потрібно від вас зараз</h2>
<p class="sub">Відповідь у чаті «Ребренд» цифрою: <b>1</b> — так · <b>2</b> — так, але… · <b>3</b> — ні.</p>
<div class="asks">{ASKS}</div></div></section>
{section('ok','s-ok','Затверджено','Погоджено замовником. Не переглядаємо, будуємо на цьому.',OK)}
{section('work','s-work','У роботі','Показали або покажемо найближчим часом. Чекаємо рішення.',WORK)}
{section('idea','s-idea','Ідеї студії','Ще не обговорювали. Дивіться як варіанти, не як план.',IDEAS)}
<section id="files" class="band light"><div class="wrap">
<h2>Файли</h2><p class="sub">Креслення й документи — на Google Drive, завжди остання версія.</p>
{FILES}</div></section>
</main>
<footer class="foot"><div class="wrap">
<p>Сторінка для команди проєкту, не для пошуковиків. Картинки з позначкою «орієнтир» — для настрою, не креслення.</p>
<p class="small">Шрифт Fixel · MacPaw · SIL Open Font License 1.1</p>
</div></footer>
</body></html>
'''
pathlib.Path('index.html').write_text(PAGE, encoding='utf-8')
print('ok')
