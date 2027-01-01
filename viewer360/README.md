# Vizualizare 3D / 360° pentru produse

Butonul „Vezi în 360°” apare singur pe pagina unui produs care are material 360°.
Un produs fără material nu arată butonul.

## Cum adaugi material la un produs

În `/admin` → Produse → produsul dorit → „Vizualizare 3D / 360°”, sau direct în
`products-data/<produs>.json`:

```json
"view360": {
  "frames": ["image/360/curea/01.jpg", "image/360/curea/02.jpg"],
  "framesTop": ["image/360/curea/sus-01.jpg"],
  "model": "viewer360/modele/curea.glb",
  "sample": false
}
```

- `frames`: poze reale de jur împrejur, în ordine. Minim 12, ideal 24. Produsul se
  rotește în sensul acelor de ceasornic, privit de sus; dacă iese invers, inversează lista.
- `framesTop` (opțional): același cerc fotografiat mai de sus. Trebuie tot minim 12 și
  prima poză din același unghi ca prima din `frames`.
- `model`: un fișier `.glb`, de exemplu o scanare făcută cu telefonul. Se folosește
  doar dacă nu sunt destule poze.
- `sample: true`: modelul este o ilustrație, iar vizualizatorul afișează permanent o notă.
  Obligatoriu pentru orice model care nu este o scanare a produsului.
- `base`: culoarea modelului; celelalte culori din pagină îl recolorează pornind de la ea.
- `models`: model separat pentru o culoare (`color` = numele din `colors`).
- `engrave: true`: doar pentru portmoneul auto; textul scris de client apare pe copertă
  (evenimentul `zalmoxis:text`, `detail.text`).
- `orbit`: unghiul de pornire, de exemplu `-30deg 75deg 105%`.

Poze recomandate: JPG, circa 1200 px pe latura mare, sub 200 KB fiecare.

## Cum se pune pe o pagină

```html
<div data-view360="curea-classic"></div>
<script type="module" src="../viewer360/viewer360.js"></script>
```

Valoarea este numele fișierului din `products-data`, fără `.json`. Culorile butonului:
`--v360-accent` și `--v360-accent-text`. Evenimentul `zalmoxis:color` (`detail.hex`)
recolorează doar ilustrațiile.

## Fișiere

- `modele/*.glb`: ilustrații 3D modelate după pozele din `image/`, cu pozele folosite ca textură
  unde se poate. Părțile care nu apar în poze sunt reconstituite.
  Culorile fără poză proprie (`-coniac`, `portofel-minimalist-maro`) sunt variante recolorate.
  Portmoneul auto este același model în toate culorile: coperta vine din poza celui negru,
  interiorul din poza celui maro.
- Un model cu o animație de o secundă numită `deschidere` (0 = închis, 1 = deschis) primește
  automat butonul „Deschide produsul”, iar produsul se deschide și la atingere.
  Opțional, `view360.open` spune cum se vede deschis: `orbit` (cu distanța în metri), `target`, `shadow: false` și
  `label: "roll"` (butonul devine „Desfășoară cureaua”).
  La portofelul mic și la rucsac interiorul este reconstituit; nu apare în nicio poză. La fel găurile curelei.
- `vendor/model-viewer.min.js`: [model-viewer](https://github.com/google/model-viewer)
  4.4.0, licență Apache 2.0. Se descarcă doar când vizitatorul deschide un model 3D.
