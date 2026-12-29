/* Wat er nieuw is aan Grogg, voor #nieuw op index.html. Alleen wat op main staat van de Mac-app of van de notch voor Windows.
   Nieuwe regel: zet hem bovenaan. De datum is de dag waarop hij op main kwam.
     ['2026-12-29', 'Mac', 'Eén zin.', [['clipnaam', 'Wat je ziet.']]],
   Waar: 'Mac', 'Windows' of 'Mac en Windows'. Clips zijn optioneel; meer clips spelen na elkaar.
   Een clip moet in sprites/clips.json staan. Ontbreekt hij, dan zet scripts/windows-sprites.sh (repo tokenburner) hem erin, met
   deze map als doel en de clipnaam erachter. Nooit act_heyboomi, act_hoc_*, act_stamp of act_scroll: die tonen een bedrijf of logo. */
window.NIEUWS = [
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
