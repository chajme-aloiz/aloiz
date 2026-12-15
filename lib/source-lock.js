// Klíč zdrojů v zařízení uživatele: původní e-maily, fotky, PDF a texty se ukládají jen zašifrované.
// Každé zařízení (prohlížeč, aplikace) si vytvoří pár klíčů RSA-OAEP. Soukromý klíč leží jen v IndexedDB tohoto
// zařízení a prohlížeč ho nedovolí vyexportovat; veřejný jde do tabulky enc_keys, aby server mohl zdroj zašifrovat.
// Obsah zdroje šifruje náhodný klíč AES-256-GCM, zabalený veřejnými klíči všech zařízení uživatele.
// Formát musí sedět s lib/source-seal.ts (serverová strana):
//   sources.enc = {v:1, keys:{<id klíče>: base64(RSA-OAEP-SHA256(klíč AES))}, data: base64(iv12 ‖ AES-GCM({body, note, names}))}
//   soubor v úložišti = iv12 ‖ AES-GCM(obsah), v sources.files je {path, type, name:"", enc:1}

const RSA = {name: "RSA-OAEP", hash: "SHA-256"};
const MAX_DEVICES = 10;
const subtle = () => globalThis.crypto?.subtle;

const toB64 = buf => { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = s => { const bin = atob(s); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };

// ---------- úložiště klíče v zařízení ----------
function idb(){
  return new Promise((res, rej) => {
    const r = indexedDB.open("aloiz-keys", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("keys");
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbDo(mode, fn){
  const db = await idb();
  try{
    return await new Promise((res, rej) => {
      const tx = db.transaction("keys", mode); const req = fn(tx.objectStore("keys"));
      tx.oncomplete = () => res(req?.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  } finally { db.close(); }
}

/** Klíč tohoto zařízení pro daného uživatele ({id, privateKey, publicKey}); když ještě není, vytvoří ho. Null, když zařízení klíč uložit neumí. */
async function deviceKey(uid){
  if (!subtle() || !globalThis.indexedDB || !uid) return null;
  const have = await idbDo("readonly", s => s.get(uid));
  if (have?.id && have.privateKey) return have;
  const pair = await subtle().generateKey({...RSA, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1])}, false, ["encrypt", "decrypt", "wrapKey", "unwrapKey"]);
  const id = toB64(crypto.getRandomValues(new Uint8Array(12))).replace(/[+/=]/g, c => ({"+": "-", "/": "_", "=": ""})[c]);
  const key = {id, privateKey: pair.privateKey, publicKey: pair.publicKey};
  await idbDo("readwrite", s => s.put(key, uid));
  // Ověření, že se klíč opravdu uložil (anonymní okno ho třeba zahodí)
  const back = await idbDo("readonly", s => s.get(uid));
  return back?.id === id ? back : null;
}

// ---------- stav pro přihlášeného uživatele ----------
let uidNow = "", mine = null, pubs = [], ready = null;

/** Po přihlášení: připraví klíč zařízení, nahlásí ho serveru a načte veřejné klíče ostatních zařízení.
 *  Vrací true, když se dá šifrovat (je spuštěné SQL zdroje-sifrovani.sql a zařízení klíč uložit umí). */
export function setupLock(supabase, uid){
  if (uid === uidNow && ready) return ready;
  uidNow = uid; mine = null; pubs = [];
  ready = (async () => {
    try{
      if (!uid) return false;
      const key = await deviceKey(uid);
      if (!key) return false;
      mine = key; // odemykat jde i bez spojení se serverem
      const pub = await subtle().exportKey("jwk", key.publicKey);
      const r = await supabase.from("enc_keys").upsert({id: key.id, user_id: uid, pub: {kty: pub.kty, n: pub.n, e: pub.e, alg: pub.alg}, last_seen: new Date().toISOString()});
      if (r.error){ console.warn("enc_keys", r.error.message); return false; }
      await loadPubs(supabase, uid);
      return pubs.length > 0;
    }catch(e){ console.warn("lock", e); return false; }
  })();
  const mineReady = ready;
  // Nepovedlo se (třeba bez signálu): příště to zkusíme znovu
  ready.then(ok => { if (!ok && ready === mineReady) uidNow = ""; });
  return ready;
}
async function loadPubs(supabase, uid){
  const r = await supabase.from("enc_keys").select("id,pub").eq("user_id", uid).order("last_seen", {ascending: false}).limit(MAX_DEVICES);
  if (r.error) return;
  const out = [];
  for (const k of r.data || []){
    try{ out.push({id: k.id, key: await subtle().importKey("jwk", {...k.pub, ext: true}, RSA, false, ["wrapKey"])}); }catch{}
  }
  if (!out.some(k => k.id === mine?.id) && mine) out.unshift({id: mine.id, key: mine.publicKey});
  pubs = out;
}
/** Konec zkoušky bez registrace: zapomenout klíč tohoto zařízení pro daného uživatele (účet už neexistuje). */
export async function forgetDeviceKey(uid){
  if (!uid) return;
  if (uid === uidNow){ uidNow = ""; mine = null; pubs = []; ready = null; }
  if (!globalThis.indexedDB) return;
  try{ await idbDo("readwrite", s => s.delete(uid)); }catch(e){ console.warn("forget key", e); }
}
/** Id klíče tohoto zařízení (nebo ""). */
export const lockId = () => mine?.id || "";

// ---------- šifrování ----------
async function aesEncrypt(aes, data){
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle().encrypt({name: "AES-GCM", iv}, aes, data);
  const out = new Uint8Array(12 + ct.byteLength); out.set(iv); out.set(new Uint8Array(ct), 12);
  return out;
}
async function aesDecrypt(aes, bytes){
  return subtle().decrypt({name: "AES-GCM", iv: bytes.subarray(0, 12)}, aes, bytes.subarray(12));
}

/** Zašifruje text zdroje pro všechna zařízení uživatele. Vrací {enc, file(blob) → Blob}, nebo null (šifrovat nejde, uloží se jako dřív). */
export async function sealText({body, note, names}){
  if (!(await ready) || !pubs.length) return null;
  const aes = await subtle().generateKey({name: "AES-GCM", length: 256}, true, ["encrypt", "decrypt"]);
  const keys = {};
  for (const p of pubs){ try{ keys[p.id] = toB64(await subtle().wrapKey("raw", aes, p.key, RSA)); }catch{} }
  if (!Object.keys(keys).length) return null;
  const data = await aesEncrypt(aes, new TextEncoder().encode(JSON.stringify({body: body || "", note: note || "", names: names || []})));
  return {
    enc: {v: 1, keys, data: toB64(data)},
    file: async blob => new Blob([await aesEncrypt(aes, new Uint8Array(await blob.arrayBuffer()))], {type: "application/octet-stream"}),
  };
}

// ---------- odemčení ----------
const opened = new Map(); // id zdroje → {aes, text}

/** Odemkne zdroj. Vrací {body, note, names, file(blob) → Blob}, null když zdroj šifrovaný není, nebo {locked:true},
 *  když ho klíč tohoto zařízení neotevře (jiné zařízení, jiný člen rodiny). */
export async function openSource(src){
  if (!src?.enc) return null;
  let o = opened.get(src.id);
  if (!o){
    await ready;
    const wrapped = mine && src.enc.keys?.[mine.id];
    if (!wrapped) return {locked: true};
    try{
      const aes = await subtle().unwrapKey("raw", fromB64(wrapped), mine.privateKey, RSA, {name: "AES-GCM"}, false, ["decrypt"]);
      const text = JSON.parse(new TextDecoder().decode(await aesDecrypt(aes, fromB64(src.enc.data))));
      o = {aes, text}; opened.set(src.id, o);
    }catch(e){ console.warn("unlock", e); return {locked: true}; }
  }
  const aes = o.aes;
  return {body: o.text.body || "", note: o.text.note || "", names: o.text.names || [],
    file: async (blob, type) => new Blob([await aesDecrypt(aes, new Uint8Array(await blob.arrayBuffer()))], {type})};
}

// ---------- staré nezašifrované zdroje ----------
let migrating = false;
/** Zašifruje uživatelovy dřívější zdroje, které ještě leží otevřeně (vzniklé před zapnutím šifrování,
 *  nebo když server klíč zařízení ještě neznal). Běží potichu na pozadí, po várkách. */
export async function migrateSources(supabase, uid){
  if (migrating || !(await ready) || uid !== uidNow) return 0;
  migrating = true; let done = 0;
  try{
    for (let round = 0; round < 10; round++){
      // Zdroje účtenek (keep_open, supabase/uctenky.sql) zůstávají nezašifrované; bez sloupce se bere vše jako dřív
      const q = () => supabase.from("sources").select("id,body,note,files").eq("user_id", uid).is("enc", null);
      let r = await q().eq("keep_open", false).order("created_at").limit(20);
      if (r.error) r = await q().order("created_at").limit(20);
      if (r.error || !r.data?.length) break;
      for (const s of r.data){
        const files = (s.files || []).filter(f => f?.path);
        const seal = await sealText({body: s.body, note: s.note, names: files.map(f => f.name || "")});
        if (!seal) return done;
        const next = [], old = [];
        let ok = true;
        for (const [k, f] of files.entries()){
          const d = await supabase.storage.from("sources").download(f.path);
          if (d.error || !d.data){ if (/not.?found|404/i.test(String(d.error?.message || d.error?.statusCode || ""))){ old.push(f.path); continue; } ok = false; break; }
          const path = uid + "/" + s.id + "/" + (k + 1) + ".enc";
          await supabase.storage.from("sources").remove([path]).catch(() => {});
          const up = await supabase.storage.from("sources").upload(path, await seal.file(d.data), {contentType: "application/octet-stream"});
          if (up.error){ ok = false; break; }
          next.push({path, type: f.type || d.data.type || "", name: "", enc: 1}); old.push(f.path);
        }
        if (!ok) return done; // nejspíš výpadek sítě: zkusí se to při dalším otevření
        const u = await supabase.from("sources").update({enc: seal.enc, body: "", note: "", files: next}).eq("id", s.id).is("enc", null);
        if (u.error) return done;
        const gone = old.filter(p => !next.some(n => n.path === p));
        if (gone.length) await supabase.storage.from("sources").remove(gone).catch(() => {});
        done++;
      }
      if (r.data.length < 20) break;
    }
  }catch(e){ console.warn("migrate", e); }
  finally{ migrating = false; }
  return done;
}
