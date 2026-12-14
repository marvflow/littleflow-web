# littleflow.cz — web Mateřské školy Little FLOW

Statický web, stejný design systém jako skolaflow.cz (`assets/css/flow.css` je 1:1 kopie, needitovat).
Vše specifické pro školku je v `assets/css/little-flow.css`.

## Struktura

```
index.html            Domů
jak-ucime.html        Jak učíme (6 pilířů + příklad projektu)
den-ve-skolce.html    Den ve školce (denní program + prostory)
skolne.html           Školné (ceník + co je zahrnuto)
navsteva.html         Návštěva — Experience Morning, Káva s ředitelkou, přijímání, adaptace, formulář
kontakt.html          Kontakt (adresa, doprava, mapa, formulář)
gdpr.html             Zásady GDPR
404.html              Stránka nenalezena (Cloudflare Pages ji servíruje automaticky)
en/…                  anglické zrcadlo všech stránek (stejné slugy)
assets/css|js         flow.css + flow.js (kopie ze skolaflow.cz), cmp.* (cookie lišta), little-flow.css
images/               obrázky (vizualizace tříd, kampus, loga, OG obrázek)
_redirects            .html → clean URL (301)
_headers              bezpečnostní hlavičky + cache
sitemap.xml, robots.txt
_templates/ + sync.py hromadná změna nav/footeru (viz níže)
```

## Deploy (Cloudflare Pages)

1. GitHub: nový repo `marvflow/littleflow-web`, větev `main`, obsah = tato složka.
2. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → repo `littleflow-web`.
   Build command: *(prázdné)* · Build output directory: `/` · Framework preset: None.
3. Po prvním deployi: Custom domains → přidat `littleflow.cz` a `www.littleflow.cz`.
4. Doména littleflow.cz: u registrátora (Thinline / Český hosting) přepnout nameservery na ty, které ukáže Cloudflare po přidání zóny (Add a site → littleflow.cz → Free).
5. Každý další `git push` do `main` = deploy (~2 min).

## Nav / footer napříč stránkami

Hlavička a patička jsou inline v každé stránce mezi značkami
`<!-- LF-NAV-START -->…<!-- LF-NAV-END -->` a `<!-- LF-FOOTER-START -->…<!-- LF-FOOTER-END -->`.

Hromadná změna: uprav `_templates/nav-cs.html`, `nav-en.html`, `footer-cs.html`, `footer-en.html`
a spusť `python3 sync.py` — propíše bloky do všech stránek (CS i EN). Skript vypíše počty.
Pozor: v šablonách je `{{SLUG}}` (pro `aria-current` a přepínač jazyka) — sync ho doplní sám.

## Formulář

Všechny formuláře posílají na stejný Apps Script endpoint jako skolaflow.cz,
`source=little-flow-form` (+ `lang`, `page`). Leady padají do tabu **Registrace** ve sdíleném Sheetu,
sloupec Zdroj = `little-flow-form`. Backend není potřeba měnit.

## Fakta na jednom místě

Experience Morning (den + čas), Káva s ředitelkou, jméno vedení a **Founding Family Rate**
jsou konstanty v hlavičce `build/common.py`. Změna ceny nebo termínu = jeden řádek + rebuild,
propíše se do všech stránek, titulků i meta popisků.

Den otevřených dveří z Eventy sheetu se už nepoužívá — nahradil ho pevný týdenní
Experience Morning (pruh pod hero na každé stránce).

Dny otevřených dveří zima 2027 (19. 1., 26. 1., 8. 2., 15. 2., vždy 17:00) — stejný princip jako skolaflow.cz:
- sekce #visit-detail (Domů, Školné, Časté otázky) = tři cesty 01/02/03: Den otevřených dveří (dlaždice s termíny
  → klik vybere přesné datum ve formuláři), Experience Morning, Káva s ředitelkou
- proužek s termíny pod hero na Domů
- vyskakovací okno `#lf-promo`: nahoře DOD s nejbližším termínem („Rezervovat místo“), pod ním FFR (`data-hide-after="2027-01-31"`)
- formuláře: „Vybírám termín“, každé datum vlastní volba (`data-lead="den_otevrenych_dveri"`, `data-dod-day`)
- `assets/js/lf-dod.js`: minulé termíny schová 3 h po začátku, po posledním zmizí celý blok i část okna;
  `?termin=2027-01-26` / `?zajem=dod` předvybere termín; test `?dodnow=2027-02-01`
- nové termíny = upravit `data-dod-date` / `data-dod-day` v HTML (dlaždice, štítky, volby formuláře, okno)

## Měření

- **Meta Pixel `2178706149380188`** (dataset „Little FLOW web“, od 10/2026). Kód v `<head>` každé stránky
  (`build/common.py` → `head()`). Startuje s `fbq('consent','revoke')` a nic neposílá, dokud návštěvník
  v cookie liště nepovolí marketingové cookies (`cmp.js` pak zavolá `consent grant` + PageView).
  Souhlas daný dřív se čte hned v hlavičce. Noscript pixel záměrně není (bez JS nejde ověřit souhlas).
- Události jdou přes `fbq('trackSingle', …)` jen do pixelu Little FLOW — GTM `GTM-KQS7FP5W` (sdílený se
  skolaflow.cz) na stránce inicializuje i pixel ZŠ FLOW `1250403810500269`.
- **Lead** se posílá po odeslání formuláře (`flow.js`), `content_name` = volba „Mám zájem o“:
  `experience_morning` / `kava_s_vedenim` / `individualni_schuzka` / `informace`.
- **UTM** (`assets/js/lf-utm.js`): `utm_source/medium/campaign/content/term` z URL se uloží do sessionStorage,
  přidají se do každého formuláře jako skrytá pole a zároveň se připíšou na konec zprávy
  („[Reklama: utm_source=…]“), aby byly v Sheetu i v e-mailu, i když backend pole utm_* neukládá.
  `?zajem=experience|kava|schuzka|info` předvybere „Mám zájem o“.
- Test: `https://www.littleflow.cz/?utm_source=meta&utm_campaign=test&utm_content=test` → povolit cookies →
  odeslat formulář → Events Manager → Test events: PageView + Lead.
