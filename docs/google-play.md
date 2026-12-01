# Aloiz na Google Play (TWA)

Apka pro Android je „rám“ (Trusted Web Activity) kolem https://aloiz.vercel.app.
Každá změna webu se v apce projeví hned, do obchodu se nová verze nahrává jen při změně ve složce `android/`.

- Název balíčku: **eu.aloiz.app** (neměnit! Pozdější nativní verze přes Capacitor musí mít stejný název i stejný podpisový klíč.)
- Projekt vygenerován nástrojem Bubblewrap (@bubblewrap/core 1.24.1), nastavení v `android/twa-manifest.json`.
- Sestavení: GitHub Actions `.github/workflows/android.yml` (Actions > Android apka > Run workflow). Výstup ke stažení jako artifact: `.aab` pro Google Play a `.apk` pro testery.
- Podpis: upload klíč (alias `upload`) je jen v GitHub Secrets `ANDROID_KEYSTORE_BASE64` a `ANDROID_KEYSTORE_PASSWORD` a v záloze u majitele. Do repozitáře nikdy.
- Google Play podepisuje apku vlastním klíčem (Play App Signing). Ztracený upload klíč jde v Play Console vyměnit (Integrita aplikace > Požádat o reset klíče pro nahrávání).
- Ověření webu: `public/.well-known/assetlinks.json` musí obsahovat SHA-256 otisk upload klíče i klíče Play App Signing (Play Console > Testování a vydání > Nastavení > Integrita aplikace > Podepisování aplikací). Bez něj apka ukazuje nahoře adresní řádek.
- Nová verze do obchodu: spustit workflow (číslo verze = číslo běhu, roste samo), stáhnout .aab, nahrát v Play Console jako nové vydání.
