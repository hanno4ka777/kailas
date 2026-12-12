# Збирає index.html сайту команди з даних нижче.
# Запуск: python3 -I _src/build.py  (з кореня репозиторію)
# Статуси: ok = затверджено (зелений), work = у роботі (жовтий), idea = ідеї студії (сірий).
import html, pathlib

UPDATED = '12.12.2026'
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
 'cost': ('16kL-Cw8SH8l-FsbnPK_ae0ntJAHPUphB', 'Кошторис до ТЗ підряднику', 'v1.3 · 13.12'),
 'tz': ('1KkoJcia0Aw_wN0ZbM5014lQEssfLtH7y', 'ТЗ підряднику · банк, проходи, тамбур', 'v1.3 · 12.12'),
 'dcode': ('1A3sXYkWuOo5mjT7HhPv7ETM3In8ZeE1C', 'Дизайн-код простору', 'v1.8 · 12.12'),
 'route': ('1ZgbFf2J3fJE6JFdbLUTASqxpz8VwKIVt', 'План залів і маршрут · вхід Б', 'v1.4 · 12.12'),
 'layout': ('1WDAbE7xM0KZpq3728mG2Jh3vabvOkC85', 'Розстановка обладнання на плані', 'v2 · 12.12'),
 'line': ('1GTe9wt118pUI-PzKtYhUUXoyTto4lJru', 'Лінія руху і знімні таблички', 'v2 · 12.12'),
 'mix': ('1-l9rY5-ODGGIyYqkU2VkjYw2h8xMjtGD', 'Обладнання · Рельєф, Рейка чи мікс · розрахунок', 'v1 · 13.12'),
 'trends': ('1oJ5u1XG8V8YXYoo0G1QOZk1U2i8lz8vi', 'Обладнання · як роблять світові бренди', 'v1 · 12.12'),
 'hall7': ('1a8zJGns0oWlKjcQBoglWzH_LesNkDnRc', 'Зал №7 і проріз замість мапи', 'v2 · 09.12'),
 'top3d': ('1vOD2BMfUC4lgOPqQuznZScaAL7JaefDW', '3D · поверх згори', '09.12'),
 'shoe': ('13NFKr6AhHQLwVeael6Lrvi_xlPx_EjYb', 'Г-стенд взуття №5 · специфікація', 'v0.2 · 09.12'),
 'relief': ('1vjRBiCfHfs1Bec-024pQljLUbfOTqrQw', 'Лінія, що змінює рельєф', 'v0.1 · 11.12'),
 'smallideas': ('13j7VMIys77IlnBs8lLr6axJLXFH1_Vmi', 'Дрібниця в №1 · ідеї й шафки', 'v0.2 · 12.12'),
 'smallbrands': ('1RsCTCNReORR9nK9ypukGney_S4IGX95B', 'Дрібниця · світові бренди й матеріали', 'v0.4 · 12.12'),
}

def btn(key=None, label=None, href=None, kind=''):
    if key:
        fid, name, ver = F[key]
        href = f'{D}{fid}/view'
        label = label or f'PDF · {ver}'
    return f'<a class="btn {kind}" href="{href}" target="_blank" rel="noopener">{html.escape(label)}</a>'

def card(st, title, text, meta, btns=(), imgs=(), wide=False, extra=''):
    im = ''.join(f'<figure{" class=full" if s.startswith(("ab_","ph_","r6_s","hooks","line_","stands","small")) else ""}><img loading="lazy" src="img/{s}" alt="{html.escape(a)}"><figcaption>{html.escape(a)}</figcaption></figure>' for s, a in imgs)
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

COST = '''<p class="costsum"><b>Кошторис до ТЗ підряднику: ≈58 500 грн</b> з резервом 15 %. Це разова сума за роботи з ТЗ, не щомісячна.</p>
<table class="cost"><tr><th>Що входить</th><th>грн</th></tr>
<tr><td>Демонтаж: ніша з мапою, виступ №6, прохід №5 ↔ №1, перегородка тамбура</td><td>4 046</td></tr>
<tr><td>Підготовка й захист: підлога, напис банку, пробний викрас</td><td>8 102</td></tr>
<tr><td>Відкоси прорізів</td><td>4 519</td></tr>
<tr><td>Фарбування вільних стін №5–№6 і тамбура</td><td>18 616</td></tr>
<tr><td>Вивіз сміття</td><td>6 000</td></tr>
<tr><td>Витратні матеріали</td><td>9 575</td></tr>
<tr><td>Резерв 15 %</td><td>7 629</td></tr>
<tr class="sum"><td>Усього</td><td>≈58 500</td></tr></table>
<p class="small">Можливі додаткові роботи, якщо погодять (стелі, стіни №1–№4, стіни після розстановки): ще ≈125 000 грн зверху, у цей кошторис не входять. Також не входять електрика, кондиціонер над входом і сталева смуга під таблички. Остаточну ціну дає підрядник після огляду. <b>До старту:</b> інженер підтверджує, що стіни й перегородка тамбура не несучі.</p>'''

OK = [
 card('ok', 'Філософія і маніфест', 'Простір сучасної культури руху. Магазин відібраного: селекція брендів і позицій на основі 10-річної експертизи в активному відпочинку.', '03.12 · Яна, Тарас', extra=MANIFEST, wide=True),
 card('ok', 'Чотири напрями й мовне правило', 'Усе, що читає покупець, — українською. Англійською лише назви напрямів і назва бренду, завжди з українським підписом.', '03.12 · замовник', extra=CAPS, wide=True),
 card('ok', 'Палітра', 'П\'ять кольорів, одна назва й один код на колір, однаково в усіх носіях і в 3D.', 'Зелений — 04.12 · палітра — 06.12 · Яна, Тарас; Діма — лайк', extra=PALETTE, wide=True),
 card('ok', 'Вхідна група: варіант Б', 'Скляну перегородку посередині тамбура прибираємо: один широкий тамбур, праворуч — у №1, ліворуч через двері Д6 — у №6. Стіна між тамбуром і №1 лишається. Каса переходить ліворуч у №1. Над входом — додатковий кондиціонер.', '12.12 · Яна (скрін у чаті) · відкрито: несучість перегородки, місце й живлення кондиціонера', [btn('route', 'План із входом Б · PDF')]),
 card('ok', 'Базові рішення по простору', 'Магазин працює під час ремонту, роботи йдуть етапами. Стіни білі або зашиті, графітових не буде. Стелі лишаються. Електрику не чіпаємо: без нових кабелів, розеток і вимикачів. Наявне обладнання використовуємо далі. Одна каса в №1, двоє продавців. Мармур банку й подіум лишаємо. Лінії на підлозі не буде. Дитячої кімнати не буде.', '02.12–12.12 · замовник; електрика — 12.12, зі слів Ханни'),
 card('ok', 'Обладнання: відповіді замовника', 'Лава — висота 38 см. Тумба рецепції — 110 см. Шафи з посудом не використовуємо. Стійка Cairn — одна. Взуття — 5 груп: трейл · хайкінг і трекінг · скелелазіння · сходження · місто. Сітку не беремо. Запасу на виду не робимо: більше простору, акцент на окремих речах. Таблички напрямів — знімні, бо колекції змінюються.', '11.12–12.12 · Яна'),
 card('ok', 'Назва: що вже вирішено', 'X-Zone не лишаємо. Без «Кулуар» у назві. KADENS — лише робоча назва, фінальну обирає замовник після опитування.', '03.12–05.12 · Тарас, Яна'),
]

WORK = [
 card('work', 'Назва бренду', 'Опитування завершено: 27 відповідей, переважно постійні покупці й знайомі магазину. Серед свого кола лідирує movecult, другим стабільно йде варіант «жодна». KADENS не отримав голосів за відповідність ідеї. Від назви залежать логотип, вивіска, домен і соцмережі.', 'Чекає: рішення замовника, планують протягом 14–18.12'),
 card('work', 'План залів і маршрут покупця', 'Головний шлях — ліворуч через Д6: №6, одяг → №7, примірочні, лаунж і книжки → №5, взуття → прохід у №1 → каса → вихід. Короткий шлях — праворуч одразу в №1. Каса — рецепція буквою Г біля лівої стіни №1.', 'Вхід Б · чекає замовника: маршрут; чи потрібен другий продавець або камера, бо шлях у №6 оминає касу', [btn('route')]),
 card('work', 'Розстановка обладнання', 'Наявне обладнання на плані з входом Б: каса в лівому куті №1, Buff, Julbo і Cairn — до правої стіни, Г-стенд взуття в №5, рейли в №6, примірочні й лаунж у №7.', 'Чекає замовника · далі: розетки біля каси й стенда — лише наявні', [btn('layout'), btn(href=SHEET_EQUIP, label='Таблиця обладнання')]),
 card('work', 'Як виглядатимуть зали', 'Чотири кадри з обладнанням за розстановкою v2 і новим світлом на старих точках. У 3D-моделі — увесь поверх: як є і як буде.', 'Кадри 12.12 · орієнтир, не план · до погодження 18.12', [btn(href='3d/', label='Відкрити 3D-модель', kind='main')], imgs=[('h1_cash.jpg', '№1 · каса ліворуч, стіл добірки'), ('h5_shoe.jpg', '№5 · Г-стенд взуття'), ('h6_cloth.jpg', '№6 · одяг'), ('h7_fit.jpg', '№7 · примірочні й лаунж')], wide=True),
 card('work', 'Дизайн-код простору', 'Біле — тло, дуб — те, на що кладуть, чорний — те, що тримає, зелений — те, що веде. Лінія руху — тонка зелена матова плівка на стіні, рельєф гір лише в одному місці на стіну. Таблички — графітові 300 × 80 із зеленим текстом, на магнітах до білої сталевої смуги: колекції змінюються — таблички переставляємо.', 'Рішення студії · чекає замовника · друк лінії — після вибору обладнання', [btn('dcode'), btn('line', 'Лінія й таблички · PDF')], imgs=[('line_signs.jpg', 'Лінія руху і знімні таблички · орієнтир, не план')], wide=True),
 card('work', 'Нове обладнання: Рельєф і Рейка', 'Рельєф — там, де гори видно: стіна взуття й стіна біля входу в №6. Рейка — там, де висить одяг. Такий мікс приблизно на 37–40 тис. грн дешевший, ніж усе в Рельєфі, і в залі більше повітря.', 'Порада студії · чекає: Яна, Тарас, Дмитро · ціни цехів', [btn('mix', 'Розрахунок · PDF'), btn('trends', 'Як роблять світові бренди'), btn('shoe', 'Г-стенд взуття')], imgs=[('relief_bank.jpg', 'Рельєф на білій стіні зали №5 · товар умовний'), ('relief_detail.jpg', 'Деталь: хребет над одягом')], wide=True),
 card('work', 'Світло без нової електрики', 'Старі світильники міняємо на нові на тих самих точках: панелі й точкові, 3000–3500 K, корпуси чорні. Нових кабелів і треків немає.', 'Чорні корпуси — Ханна й Діма, 12.12 · лампи замовник уже купив: підганяємо до них · чи можна міняти світильник на наявній точці — уточнити', imgs=[('ab_6_l1.jpg', 'Зал №6 · як є і як буде'), ('ab_1_l1.jpg', 'Зал №1 · сітка стелі лишається')], wide=True),
 card('work', 'Стіни: демонтаж і прорізи', 'Прибираємо скляну перегородку посередині тамбура, нішу з мапою між №6 і №7 (проріз 1900 мм) і виступ біля мапи в №6. Прохід №5 ↔ №1 уже є, ширину визначаємо на місці.', 'Умова старту — несучість стін підтверджує інженер', imgs=[('map_before.jpg', 'Ніша з мапою зараз'), ('map_after.jpg', 'Після прорізу · орієнтир')], wide=True),
 card('work', 'Підрядник: роботи, ТЗ і кошторис', 'Спершу банківська частина №5–№7. Стіни — білі NCS S 0500-N, глибокий мат, спершу пробний викрас 1 × 1 м. Мармурову підлогу й подіум не фарбуємо, захищаємо. Електрику не чіпаємо.', 'Орієнтир студії 13.12 · замовник планує старт 14–18.12', [btn('tz', 'ТЗ · PDF'), btn('cost', 'Кошторис · PDF'), btn(href=SHEET_CONTRACTOR, label='Роботи й кошторис')], imgs=[('ph_9621.jpg', 'Зал №5 · зараз і після фарбування'), ('ph_9622.jpg', 'Чорна скляна стіна · тут стане стенд взуття')], wide=True, extra=COST),
 card('work', 'Шрифт і написи', 'Fixel — український шрифт від MacPaw, спокійно читається на табличках, бирках і в соцмережах. Шрифт самої назви — окремо, після фінальної назви.', 'Пропозиція студії 06.12 · чекає слова замовника', imgs=[('napysy.jpg', 'Приклади написів Fixel')]),
 card('work', 'Настанови бренду', 'Чернетка правил: голос, кольори, шрифт, лінія руху, таблички, бирки, соцмережі. Затверджені частини — у зеленому блоці вище.', 'Чернетка 6.1 · 06.12 · файл — у Ханни'),
]

IDEAS = [
 card('idea', 'Зал №7: лекції й кінопокази', 'Увечері зал працює для подій на ~20 людей: екран, що опускається перед подіумом, примірочні на подіумі за ним. Ще ~6 місць у №6 навпроти прорізу.', 'Замовник розглядає · ще не вирішено', [btn('hall7')], imgs=[('r7_event.jpg', 'Зал №7 у режимі події · орієнтир')]),
 card('idea', 'Дрібниця в залі №1', 'Касета, острів «ящики», шафа з комірками, дубова панель біля каси. Порівняння світових брендів і дешевших матеріалів: ЛДСП «дуб», фанера.', 'Пропозиція 11–12.12 · ще не обговорювали', [btn('smallideas', 'Ідеї й шафки'), btn('smallbrands', 'Бренди й матеріали')], imgs=[('small_items.jpg', 'Що беремо з інших магазинів')], wide=True),
]

ASKS = '''<article class="ask"><p class="who">Замовник · зараз</p><h3>Маршрут і розстановка</h3><p>Головний шлях — ліворуч у №6 → №7 → №5 → каса в №1. Короткий — праворуч одразу в №1. Від цього залежать кадри залів і робота підрядника.</p><p class="q">Погоджуєте маршрут і розстановку? 1 / 2 / 3</p></article>
<article class="ask"><p class="who">Замовник · цього тижня</p><h3>Обладнання: Рельєф чи мікс</h3><p>Студія радить мікс: Рельєф на взутті й біля входу, Рейка під одяг. Дешевше і більше повітря.</p><p class="q">Берете мікс? 1 / 2 / 3</p></article>
<article class="ask"><p class="who">Замовник</p><h3>Назва після опитування</h3><p>Логотип, вивіска й домен чекають на назву.</p><p class="q">Яку назву берете в роботу? Напишіть назву або «шукаємо далі».</p></article>'''

def flist(keys):
    return ''.join(f'<li><a href="{D}{F[k][0]}/view" target="_blank" rel="noopener">{F[k][1]}</a><span>{F[k][2]}</span></li>' for k in keys)

FILES = f'''<div class="fgrid">
<div><h3 class="fh">Обміри й креслення</h3><ul class="files">{flist(['album','plan','measured','tambour','bank'])}</ul></div>
<div><h3 class="fh work">У роботі</h3><ul class="files">{flist(['route','layout','dcode','line','tz','cost','mix','trends','shoe'])}<li><a href="{SHEET_CONTRACTOR}" target="_blank" rel="noopener">Роботи й кошторис (таблиця)</a><span>таблиця</span></li><li><a href="{SHEET_EQUIP}" target="_blank" rel="noopener">Обладнання (таблиця)</a><span>таблиця</span></li></ul></div>
<div><h3 class="fh idea">Ідеї студії</h3><ul class="files">{flist(['hall7','smallideas','smallbrands'])}</ul></div>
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
<span class="step done">Відповіді про обладнання<small>11.12</small></span>
<span class="step done">Вхід Б<small>12.12</small></span>
<span class="step now">Погодження 1<small>14–15.12 · маршрут, розстановка, обладнання</small></span>
<span class="step">Старт ремонту<small>14–18.12 · демонтаж, фарбування</small></span>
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
