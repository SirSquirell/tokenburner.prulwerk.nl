/* Wat er nieuw is aan Grogg, voor #nieuw op index.html. Alleen wat op main staat van de Mac-app of van de notch voor Windows.
   Nieuwe regel: zet hem bovenaan. De datum is de dag waarop hij op main kwam.
     ['2026-12-29', 'Mac', 'Eén zin.', [['clipnaam', 'Wat je ziet.']]],
   Waar: 'Mac', 'Windows' of 'Mac en Windows'. Clips zijn optioneel; meer clips spelen na elkaar.
   Een clip moet in sprites/clips.json staan. Ontbreekt hij, dan zet scripts/windows-sprites.sh (repo tokenburner) hem erin, met
   deze map als doel en de clipnaam erachter. Nooit een clip met een bedrijf of logo: zie EXCLUDE in design/landing/build-sprites.py. */
window.NIEUWS = [
  ['2026-12-31', 'Mac', 'Gooi een balletje, en hij rent erachteraan en brengt het terug. Je vindt het in zijn menu.', [
    ['bal_kijk', 'Hij kan niet wachten.'], ['bal_pak_l', 'Hij raapt de bal op.'], ['bal_geef_l', 'En legt hem weer voor je neer.']]],
  ['2026-12-31', 'Mac', 'Heel soms speelt hij verstoppertje. Alleen zijn vlam steekt nog uit. Klik erop en je hebt hem.', [
    ['spel_sst', 'Sst, niet verklappen.'], ['spel_tada', 'Gevonden!']]],
  ['2026-12-31', 'Mac', 'Hij heeft een huisdier: Vonkje. Het loopt met hem mee en je kunt het in het menu uitzetten.', [
    ['vonk_voer', 'Vonkje krijgt een token.'], ['vonk_steel', 'En pakt er zelf een als Grogg het vergeet.']]],
  ['2026-12-31', 'Mac', 'Grogg en Codex doen nu ook dingen samen.', [
    ['guest_pass', 'Allebei lang bezig: ze geven een envelop door.'], ['guest_wave', 'Lang niet geweest: Codex zwaait om de hoek.']]],
  ['2026-12-31', 'Mac', 'Hij spreekt nu ook Engels. De taal volgt je Mac, of je kiest hem in de instellingen.'],
  ['2026-12-31', 'Mac', 'Op de kaart heeft hij een eigen kamertje, met een plantje en een souvenir voor elke mijlpaal.'],
  ['2026-12-31', 'Mac', 'In zijn plakboek staan al zijn bewegingen. Wat je nog niet zag, is een silhouet.'],
  ['2026-12-31', 'Windows', 'In de notch kun je zijn ongeduld en de vuurbal uitzetten.'],
  ['2026-12-30', 'Mac', 'Schakelt Claude Codex in, dan komt die bij Grogg op bezoek.', [
    ['act_codex', 'Grogg geeft hem een briefje met het werk.'], ['guest_return', 'Klaar: Codex brengt een pakje terug.']]],
  ['2026-12-30', 'Mac', 'Op de kaart zie je wie op je wacht, hoe lang al en welke sessies klaar zijn.'],
  ['2026-12-30', 'Mac', 'Hij onthoudt zijn plek per schermopstelling en kan je volgen naar het scherm waarop je werkt.'],
  ['2026-12-30', 'Mac', 'Van december tot en met februari draagt hij een wintermuts die je in het menu kunt uitzetten.'],
  ['2026-12-30', 'Mac', 'Hij vertelt verhaaltjes in twee bewegingen en laat vaker iets zien dat je lang niet zag.'],
  ['2026-12-30', 'Mac', 'Hij werkt nu met VoiceOver en houdt rekening met ‘Beweging verminderen’.'],
  ['2026-12-30', 'Mac en Windows', 'Eén bestand bepaalt nu op beide systemen hoe hij reageert.'],
  ['2026-12-30', 'Mac', 'Werken er vier of meer agents tegelijk, dan vliegt er een zwerm groggbees om hem heen.', [['act_swarm', 'Vijf kleine Grogg-bijen, met zijn vlam als angel.']]],
  ['2026-12-30', 'Mac', 'Bij hard werk eet hij nu ook warm, en bij nadenken pakt hij er iets bij.', [
    ['burn_soup', 'Tokensoep, met damp.'], ['burn_popcorn', 'Tokens poffen in zijn emmertje.'],
    ['think_puzzle', 'Een puzzel, tot het laatste stukje past.'], ['think_stroll', 'IJsberen met zijn handen op zijn rug.']]],
  ['2026-12-30', 'Mac', 'Heeft hij even niets te doen, dan verzint hij wat.', [
    ['idle_butterfly', 'Een vlinder op zijn neus.'], ['idle_water', 'Hij geeft een zonnebloem water.'],
    ['idle_shadow', 'Een schaduwspel bij zijn eigen vlam.'], ['idle_balloon', 'Een ballon, tot die knapt.'], ['sleep_blanket', 'En hij slaapt onder een lappendeken.']]],
  ['2026-12-30', 'Mac', 'Een bestand bekijken, een map bekijken en overleg tussen agents hebben een eigen beweging.', [
    ['act_cat', 'Het commando cat: er komt een kat langs.'], ['act_drawer', 'Een map: hij zoekt in zijn archiefkast.'], ['act_walkie', 'Overleg: hij praat in een portofoon.']]],
  ['2026-12-30', 'Mac', 'Hij kent nu feestdagen door het hele jaar.', [
    ['moment_kerst', 'Kerst: muts en sjaal.'], ['moment_pasen', 'Pasen: een ei in het gras.'], ['moment_koning', 'Koningsdag: een oranje vlam.'],
    ['moment_waaier', 'Zomer: hij waaiert zich koelte toe.'], ['moment_ijsje', 'En zijn ijsje smelt.'], ['moment_zwemband', 'Of hij pakt zijn zwemband.'],
    ['moment_pompoen', '31 oktober: een pompoen.'], ['moment_taart', '8 november: zijn verjaardag.']]],
  ['2026-12-30', 'Mac', 'Hij viert mijlpalen.', [
    ['mile_medal', 'Vijf werkdagen op rij: een medaille.'], ['mile_trophy', 'Een record: een beker.'],
    ['mile_sweat', 'Duizend tool-calls op een dag: zweet.'], ['mile_press', 'De eerste compaction van de dag: papier wordt een blokje.']]],
  ['2026-12-30', 'Mac', 'Duurt een beurt lang, dan moppert hij een paar keer en legt zich er dan bij neer.', [['ong_hourglass', 'Hij kijkt naar de zandloper.'], ['ong_cards', 'Hij bouwt een kaartenhuis.']]],
  ['2026-12-30', 'Mac en Windows', 'Je kunt hem aaien. Blijf je lang boven hem hangen, dan wordt hij verlegen.'],
  ['2026-12-30', 'Mac en Windows', 'Wacht Claude op jou, dan blijft zijn hand omhoog tot je antwoordt.', [['wait_tiptoe', 'Hij gaat er zelfs voor op zijn tenen staan.']]],
  ['2026-12-30', 'Mac', 'Er is een instellingenvenster: stille uren, ongeduld en welke reacties je wilt zien.'],
  ['2026-12-30', 'Windows', 'De notch heeft een lijstje "Aan de beurt": wie op je wacht en wat klaar is.'],
  ['2026-12-30', 'Windows', 'Draait de notch na een update niet goed, dan komt de vorige versie vanzelf terug.'],
  ['2026-12-29', 'Mac en Windows', 'Op 31 december en 1 januari steekt hij vuurwerk af.', [['moment_vuurwerk', 'Een sterretje, en vuurpijlen uit zijn vlam.']]],
  ['2026-12-29', 'Mac', 'Zoekt Claude in je mail of chats, dan krijgt hij post.', [['act_mail', 'Hij maakt een envelop open en leest de brief.']]],
  ['2026-12-29', 'Mac', 'Voor een screenshot, een grafiek, een document en iets inplannen heeft hij nu een eigen voorwerp.', [
    ['act_camera', 'Een screenshot: hij maakt een foto.'], ['act_chart', 'Een grafiek: de staafjes groeien.'],
    ['act_printer', 'Een document: het rolt uit zijn printer.'], ['act_alarm', 'Iets inplannen: hij zet een wekker.']]],
  ['2026-12-29', 'Mac', 'Verandert Claude de maat van een browservenster, dan doet hij dat na.', [['act_frame', 'Hij trekt een lijstje groter en kleiner.']]],
  ['2026-12-29', 'Mac', 'Bij een skill voor animatie of design pakt hij een flipboekje.', [['act_flipbook', 'Hij bladert het door.']]],
  ['2026-12-29', 'Windows', 'In de notch reageert hij op de app die je naar voren haalt.', [['idle_bop', 'Een muziekapp: hij knikt mee.'], ['run_hammer', 'Een terminal: hij hamert.']]],
  ['2026-12-28', 'Mac', 'Zes soorten commando\'s hebben een eigen beweging.', [
    ['act_twig', 'Versiebeheer: hij plant een takje.'], ['act_kettle', 'Een script: hij roert in een keteltje.'],
    ['act_plane', 'Het netwerk: hij gooit een papieren vliegtuigje.'], ['act_stack', 'Kopiëren: hij stapelt blokjes.'],
    ['act_candle', 'Een proces stoppen: hij blaast een kaarsje uit.'], ['act_broom', 'Weggooien: hij veegt.']]],
  ['2026-12-28', 'Mac', 'Bij de lunch, de avond, de nacht, het weekend en maandagochtend heeft hij iets bij zich.', [
    ['moment_lunch', 'Lunch: een boterham.'], ['moment_lamp', 'Na 21:00: een bureaulampje.'], ['moment_nightcap', 'Na 23:30: een slaapmuts.'],
    ['moment_shades', 'Weekend: een zonnebril.'], ['moment_mug', 'Maandagochtend: een grote mok.']]],
  ['2026-12-28', 'Mac', 'In de jacht zet je je tokentotaal tegenover dat van een rivaal. De totalen vul je zelf in, Grogg telt erbij wat hij op je Mac ziet.'],
  ['2026-12-28', 'Windows', 'Op vrijdagmiddag laat een wolkje je week zien: beurten, commits en uren achter de pc.'],
  ['2026-12-25', 'Mac', 'Hij speelt luchtgitaar. Die beweging kwam uit de groeiroutine.', [['idle_airguitar', 'Drie keer aanslaan, en een sprongetje.']]],
  ['2026-12-22', 'Windows', 'De notch toont meldingen van apps die je aanvinkt, alleen de naam en het aantal.'],
  ['2026-12-22', 'Windows', 'Nieuwe schermafdrukken komen vanzelf op de plank in de notch.'],
  ['2026-12-18', 'Mac', 'Hij trekt zijn aanwijsstok als een zwaard. Ook uit de groeiroutine.', [['idle_sword', 'Eén uitval, en een knikje.']]],
  ['2026-12-13', 'Windows', 'De notch heeft tien uiterlijken om uit te kiezen.'],
  ['2026-12-10', 'Windows', 'Ook in de notch wordt hij ongeduldig, met vuurbal.', [['ong_fireball', 'Hij gooit een vuurbal.']]],
];
