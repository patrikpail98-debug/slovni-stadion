# Písmenkový stadion

Online slovní hra v češtině pro dva hráče.

- Jeden hráč vytvoří hru a pošle druhému odkaz.
- 6 kol po 45 sekundách, z 11 písmen se skládají slova (aspoň 3 písmena).
- Slovo má tolik bodů, kolik má písmen; od 5. písmene přibývají 2 body navíc za každé. Náskok 25 bodů je gól.
- Při stejném počtu gólů rozhodují body.

## Spuštění

Statická stránka, stačí libovolný web server (např. GitHub Pages):

```
python -m http.server 8766
```

Stránka zakladatele hry musí zůstat otevřená po celý zápas.

## Cizí součásti

- Slovník: [wooorm/dictionaries, cs](https://github.com/wooorm/dictionaries/tree/main/dictionaries/cs), GNU/GPL, viz `dict/license`.
- Spojení hráčů: [PeerJS](https://peerjs.com/) (načítá se z jsDelivr, používá veřejný server PeerJS).
