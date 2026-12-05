---
name: webtekst
description: Schrijft en schrapt Nederlandse tekst voor websites en projectpagina's (prulwerk.nl en projectsites, README's, kaartjes, koppen, bijschriften, meta-descriptions) zodat er alleen staat wat de bezoeker iets geeft, zonder AI-trekjes. Gebruik bij elke nieuwe of gewijzigde zichtbare tekst op een pagina, en wanneer de gebruiker zegt dat tekst "slop", "AI", "marketing", "te lang", "onzin" of "raar" is, of vraagt om "schrappen", "inkorten", "minder tekst", "menselijker".
---

# Webtekst

Bijna alle slop op een website is tekst die er niet had moeten staan. Een zin die niets
toevoegt, wordt van herschrijven niet beter. Daarom eerst schrappen, dan pas schaven.

Voor documenten die over meerdere rondes zijn gegroeid is `antibullshit` er. Deze skill is
voor tekst die een bezoeker leest.

## Stap 1. Schrappen

Vraag per zin twee dingen:

1. Wat weet de bezoeker niet meer als deze zin weg is?
2. Wat kan de bezoeker niet meer beslissen of doen zonder deze zin?

Twee keer "niets", dan gaat hij eruit. Ook als hij klopt: correcte details die niemand
nodig heeft zijn de meest voorkomende slop op een projectpagina. Niet inkorten, weghalen.

Kijk daarna naar de pagina als geheel. Hetzelfde punt in twee secties, dan blijft het op
de beste plek staan en verdwijnt het elders. Typisch: de demo-melding, "nog niet te
downloaden", en dezelfde garantie in een eigen sectie en nog eens in een lijst.

Vaste kandidaten:

| Plek | Weg als hij |
|---|---|
| Kop | een loze slogan is. Een korte kop die zegt waar de pagina voor staat mag |
| Intro | aankondigt wat de pagina gaat laten zien |
| Uitleg bij een afbeelding of demo | beschrijft wat de bezoeker al ziet ("links staat..., rechts...") |
| Bijschrift | de kop of de alinea erboven herhaalt |
| Alinea onder een kop | de kop in meer woorden herhaalt |
| Laatste zin van een blok | samenvat wat er net stond, of een oneliner is ("Simpel.") |
| Featurelijst | eigenschappen noemt die elk vergelijkbaar ding heeft ("snel", "licht", "gebruiksvriendelijk") |
| Knop of link | meer woorden heeft dan de handeling ("Ontdek hoe het werkt" wordt "Hoe het werkt") |
| Meta-description | de paginatitel herhaalt met bijvoeglijke naamwoorden erbij |

Een blok van drie alinea's dat na schrappen één zin is, wordt die ene zin.

## Stap 2. Feiten en verplichte zinnen bewaken

Schrappen haalt opvulling weg, geen informatie. Controleer na stap 1 dat elk feit, getal,
naam en elke beperking er nog staat, of bewust weg is en in de rapportage genoemd wordt.

Altijd laten staan:

- Een eerlijke beperking: "niet te downloaden", "alleen macOS", "proof of concept".
- Wat de poortwachter van de site eist. Voor prulwerk.nl staat dat in
  `.claude/agents/portfolio-manager.md`: voor wie het is, de demo-markering, de
  wakker-worden-melding, een Status-regel met datum.

Voeg niets toe wat je niet in het project kunt aanwijzen. Geen aantallen of frequenties
die vanzelf verouderen. Een datum mag alleen als stand ("Stand: december 2026").

## Stap 3. Trekjes

Pas nu, op wat over is. Eén trekje alleen is zelden een probleem; twee in dezelfde
alinea wel.

Zinsbouw:

- "Niet X, maar Y" en "Het is geen X, het is Y" om gewicht te maken. Zeg Y.
- Opbouw met dubbele punt naar een onthulling: "Het geheim: ..." "Het resultaat: ...".
- Drietallen uit gewoonte: "snel, licht en slim". Twee is vaak genoeg, één ook.
- Gedachtestreepjes als verbinding tussen zinsdelen. Gebruik een punt, komma of dubbele punt.
- Een retorische vraag als opening: "Wat als je bureau kon meeleven?"
- Fragmenten op rij voor effect: "Geen gedoe. Geen kosten. Gewoon werken."
- "Of je nu ... of ..." en "Van ... tot ...": een opsomming die nergens heen gaat.
- Voorwerpen die handelen: "de app brengt je bureau tot leven". Zeg wat er gebeurt. Een
  personage als Grogg mag wel kijken, wachten en juichen.
- "Fungeert als", "dient als", "biedt", "beschikt over" waar "is" of "heeft" volstaat.
- Steeds een ander woord voor hetzelfde ding (Grogg, het mannetje, je maatje, de mascotte).
  Kies één naam.
- Vertaald Engels: "maakt het verschil", "het draait om", "op het volgende niveau",
  "game changer", "aan de slag gaan met".

Woorden die bijna altijd weg kunnen of concreet moeten:

naadloos, moeiteloos, krachtig, slim (zonder uitleg), uniek, innovatief, revolutionair,
ultiem, robuust, intuïtief, gebruiksvriendelijk, ervaring (voor gebruik), oplossing,
ontdek, duik in, tot leven brengen, in een handomdraai, met gemak, op maat, zorgt ervoor
dat, speelt een cruciale rol, het mooie is, kortom, simpelweg, eigenlijk, echt (als
versterker), helemaal, zeker weten.

Opmaak:

- Vetgedrukte aanloop voor elke bullet. Schrijf een zin.
- Bullets voor iets wat in één zin past.
- Engelse Hoofdletters In Nederlandse Koppen. Alleen de eerste letter groot.
- Uitroeptekens en emoji in lopende tekst.

## Wat je laat staan

- Een specifiek, raar detail. Dat is de stem van de maker.
- Humor en droogheid die er al stonden, ook een bewuste parallel ("Werkt Claude, dan
  werkt hij.").
- Een lange zin die iets uitlegt. Lengte is geen slop, leegte wel.
- Vaktermen en productnamen, ook als ze Engels zijn.
- De toon uit de huisstijl van de site (voor prulwerk: kleine letter, droog, nooit meer
  beloven dan er staat).

Ga niet kunstmatig "menselijk" schrijven: geen bewust lelijke zinnen, geen verzonnen
anekdotes, geen spreektaal die de maker niet gebruikt.

## Stap 4. Controle

```bash
grep -nE ' (—|–|&mdash;|&ndash;) |[[:alpha:]]!( |<|$)' <bestand>
```

Elke treffer in een zin is een gedachtestreepje of uitroepteken dat weg moet. Code,
citaten, namen en een streepje als scheider in een label (`01 — webapp`) laat je staan.

Lees daarna de pagina van boven naar beneden als bezoeker die het project niet kent:
weet je na de eerste twee zinnen wat het is en of het voor jou is? Zo niet, dan staat
het belangrijkste te laag.

## Rapportage

Lever de nieuwe tekst plus een korte lijst van wat eruit is: per geschrapte zin het
citaat en één woord reden (herhaling, aankondiging, slogan, leeg, samenvatting, detail).
Feiten die bewust weg zijn apart, met reden. Geen score: een getal nodigt uit om op het
getal te sturen in plaats van op de tekst.
