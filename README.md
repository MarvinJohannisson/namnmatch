# Namnmatch

En mobilvänlig, Tinder-liknande barnnamnsapp där du och din sambo kan swipa på varsin telefon bland **över 1 600 svenska, fornnordiska och internationella namn** (som förekommer i Sverige) och direkt se när ni matchar.

- **Live via GitHub Pages:** https://marvinjohannisson.github.io/namnmatch/
- **Varje namn visas bara en gång:** Alla swipes sparas så att inga namn upprepas.
- **Realtidssynk helt gratis (utan betalkort):** Drivs av Firebase Spark-planen (Firestore + Anonym inloggning).
- **Känns som en app i mobilen:** Öppna länken i Safari/Chrome på mobilen och välj **Lägg till på hemskärmen**.

---

## Kom igång med gratis realtidssynk (Firebase Spark, 2 minuter)

Firebase **Spark-planen** är permanent gratis utan betalkort och rymmer upp till 50 000 läsningar och 20 000 skrivningar per dag.

1. Gå till [Firebase Console](https://console.firebase.google.com/?utm_source=antigravity) och klicka **Create a project** (behåll gratisplanen **Spark**).
2. Aktivera **Authentication → Sign-in method → Anonymous** (tryck *Enable* och *Save*).
3. Gå till **Build → Firestore Database → Create database**, välj region (t.ex. `eur3` eller `europe-north1`) och skapa databasen.
4. Öppna fliken **Rules** i Firestore, kopiera innehållet från [`firestore.rules`](./firestore.rules) i detta repo och klicka **Publish**.
5. Gå till **Project Settings (kugghjulet) → Your apps → Web (`</>`)**, registrera appen och kopiera ditt `firebaseConfig`-objekt.
6. Koppla appen på ett av två sätt:
   - **Snabbast (direkt i mobilen):** Öppna appen, gå till fliken **Tillsammans → Koppla Firebase Spark**, klistra in `firebaseConfig` och klicka **Spara**. Skapa ett parrum och skicka inbjudningslänken till din sambo — länken konfigurerar din sambos telefon automatiskt!
   - **Permanent i repot:** Klistra in `firebaseConfig` i [`src/firebaseConfig.ts`](./src/firebaseConfig.ts) under `DEFAULT_FIREBASE_CONFIG` och pusha till `main`. Då byggs GitHub Pages om automatiskt inom ~30 sekunder.

---

## Lokal utveckling

```bash
npm install
npm run dev
```

Kör tester och produktionsbygge:

```bash
npm test
npm run build
```
