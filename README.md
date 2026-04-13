# Pirate Game Full

## Lancement rapide (frontend + backend ensemble)

Depuis la racine du projet:

```bash
npm install
npm run setup
npm run dev
```

Cette commande lance:

- le backend sur `http://localhost:3001`
- le frontend sur `http://localhost:5173`

## Lancement composant par composant

### Backend

```bash
cd backend
npm install
npm run start:dev
```

Tests unitaires backend:

```bash
cd backend
npm test
```

API test rapide:

```bash
curl http://localhost:3001/health
curl http://localhost:3001/teams
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Scripts utiles (racine)

- `npm run dev` : lance backend + frontend en parallele
- `npm run dev:backend` : lance uniquement le backend
- `npm run dev:frontend` : lance uniquement le frontend

## Connexion equipe via QR code

- Ouvre l'ecran carte: `http://localhost:5173/screen/map`
- Un QR code est affiche dans le panneau "Connexion equipe"
- En scannant ce QR code, le telephone ouvre `http://<host-front>/team/connect`
- Depuis cette page mobile, chaque joueur peut:
	- creer une nouvelle equipe
	- rejoindre une equipe existante
- L'equipe choisie est memorisee dans le navigateur du telephone
