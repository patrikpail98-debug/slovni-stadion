# Písmenkový stadion

Online slovní hra v češtině pro dva hráče.

- Jeden hráč vytvoří hru a pošle druhému odkaz.
- 6 kol po 90 sekundách, z 11 písmen se skládají podstatná jména v 1. pádě (aspoň 3 písmena).
- Slova, která mají oba, se ruší. Písmena zbylých slov posouvají po 20 polích, 21. pole je gól. Když přesáhnou oba, rozhodne delší posun.
- Žlutá karta: kratší nejdelší slovo. Červená: soupeř využil všechna písmena, v dalším kole máš o jedno méně.
- Při stejném počtu gólů rozhoduje součet polí.

## Spuštění

Statická stránka, stačí libovolný web server (např. GitHub Pages):

```
python -m http.server 8766
```

Stránka zakladatele hry musí zůstat otevřená po celý zápas.

## Cizí součásti

- Slovník: MorfFlex CZ 2.0 (ÚFAL UK) v převodu UniMorph, CC BY-NC-SA 4.0, viz `dict/LICENSE.md`. Hra je proto jen pro nekomerční použití.
- Spojení hráčů: [PeerJS](https://peerjs.com/) (načítá se z jsDelivr, používá veřejný server PeerJS).
