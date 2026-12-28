-- Aloiz: akční ceny z letáků v Nákupu (28. 12. 2026). ZKOUŠKA jen pro správce (ADMIN_EMAILS).
-- Spusťte celé v Supabase > SQL Editor > New query > Run. Dá se spustit opakovaně, nic nesmaže.
-- Čte a zapisuje jen server, uživatelé k tabulce přístup nemají.
create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  shop text not null,                    -- lidl, kaufland… (lib/deals.js)
  name text not null,                    -- výrobek podle letáku
  what text[] not null default '{}',     -- obecné názvy, podle kterých se hledá v nákupním seznamu
  pack text not null default '',         -- balení podle letáku
  amount numeric,                        -- množství v g, ml nebo ks kvůli ceně za kilo
  unit text not null default '',
  price numeric not null check (price > 0),
  old_price numeric,
  card_price numeric,                    -- cena s věrnostní kartou
  valid_from date not null,
  valid_to date not null,
  created_at timestamptz not null default now(),
  unique (shop, name, pack, valid_from)
);
create index if not exists deals_valid_idx on public.deals (valid_to);
alter table public.deals enable row level security;
revoke all on public.deals from anon, authenticated;
grant all on public.deals to service_role;

-- Pár skutečných akcí na začátek, opsaných z webu Lidlu a Kauflandu 28. 12. 2026
insert into public.deals (shop, name, what, pack, amount, unit, price, old_price, card_price, valid_from, valid_to) values
  ('lidl', 'Kuřecí prsní řízky XXL', array['kuřecí prsa','kuřecí řízky','kuřecí maso'], 'cena za 1 kg', 1000, 'g', 89.9, null, null, '2026-12-28', '2026-12-31'),
  ('lidl', 'Coca-Cola Regular/Zero', array['coca cola','kola','limonáda'], '2 l', 2000, 'ml', 31.9, null, null, '2026-12-28', '2026-12-31'),
  ('lidl', 'Jahody', array['jahody','ovoce'], '250 g', 250, 'g', 39.9, 79.9, null, '2026-12-28', '2027-01-03'),
  ('lidl', 'Pilos Eidam 30% plátky', array['eidam','plátkový sýr','sýr'], '100 g', 100, 'g', 12.9, 19.9, null, '2026-12-28', '2027-01-03'),
  ('lidl', 'Velkopopovický Kozel Světlý ležák 11°', array['pivo','ležák'], '6 x 0,5 l', 3000, 'ml', 99.9, null, null, '2026-12-28', '2027-01-03'),
  ('lidl', 'Kuřecí prsní a stehenní řízky mix', array['kuřecí řízky','kuřecí maso'], 'cena za 1 kg', 1000, 'g', 109.9, null, null, '2026-12-28', '2027-01-03'),
  ('lidl', 'Veka', array['veka'], '400 g', 400, 'g', 22.9, null, null, '2026-12-28', '2027-01-03'),
  ('lidl', 'Vepřová plec', array['vepřová plec','vepřové maso'], 'cena za 1 kg', 1000, 'g', 59.9, null, null, '2027-01-02', '2027-01-03'),
  ('lidl', 'Bílé hrozny bezsemenné', array['hrozny','hroznové víno','ovoce'], '500 g', 500, 'g', 49.9, 69.9, null, '2027-01-02', '2027-01-03'),
  ('kaufland', 'Tatra Tvaroh polotučný', array['tvaroh'], '250 g', 250, 'g', 20.9, 29.9, 18.9, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Bohemilk Máslo', array['máslo'], '250 g', 250, 'g', 29.9, null, 27.9, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Bohemilk Farmářské mléko', array['čerstvé mléko','mléko'], '1 l', 1000, 'ml', 21.9, 39.9, 19.9, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Madeta Jihočeské mléko trvanlivé plnotučné', array['trvanlivé mléko','mléko'], '1 l', 1000, 'ml', 14.9, null, 11.9, '2026-12-28', '2026-12-29'),
  ('kaufland', 'Kunín Sametový jogurt', array['jogurt'], '150 g', 150, 'g', 6.9, 15.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Philadelphia čerstvý smetanový sýr', array['smetanový sýr','čerstvý sýr','philadelphia'], '125 g', 125, 'g', 35.9, 59.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Vepřová krkovice bez kosti', array['krkovice','vepřová krkovice','vepřové maso'], 'cena za 1 kg', 1000, 'g', 74.9, 196.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Vepřová pečeně s kostí', array['vepřová pečeně','vepřové maso'], 'cena za 1 kg', 1000, 'g', 82.9, 199.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Pejskar Frankfurtské párky', array['párky','párek'], '100 g', 100, 'g', 19.9, 32.5, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Kuřecí horní stehna chlazená', array['kuřecí stehna','kuřecí maso'], 'cena za 1 kg', 1000, 'g', 79.9, 109.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Jablka Idared', array['jablka','jablko','ovoce'], '1 kg', 1000, 'g', 19.9, 29.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Grepy červené', array['grepy','grep','ovoce'], '1 kg', 1000, 'g', 34.9, 44.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Rajčata keříková', array['rajčata','rajče','zelenina'], '1 kg', 1000, 'g', 59.9, 89.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Avokádo zralé', array['avokádo'], '1 ks', 1, 'ks', 34.9, 49.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Hrozny bílé bezsemenné', array['hrozny','hroznové víno','ovoce'], '500 g', 500, 'g', 39.9, 79.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Pomeranče XXL', array['pomeranče','pomeranč','ovoce'], '3 kg', 3000, 'g', 64.9, null, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Vitana Rýže', array['rýže'], '8 x 100 g', 800, 'g', 39.9, 69.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Lagris Čočka', array['čočka'], '500 g', 500, 'g', 34.9, null, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Bell Řepkový olej', array['řepkový olej','olej'], '1 l', 1000, 'ml', 36.9, 82.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Franz Josef Kaiser Olivový olej', array['olivový olej'], '1 l', 1000, 'ml', 199.9, null, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Bageta', array['bageta','bagety'], '220 g', 220, 'g', 9.9, 19.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Pekařova houska', array['houska','housky'], '65 g', 65, 'g', 2.5, 3.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Veka tuková krájená', array['veka'], '360 g', 360, 'g', 17.9, null, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Toustový chléb pšeničný', array['toustový chléb','toustový chleba','toasťák'], '750 g', 750, 'g', 35.9, 49.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Coca-Cola', array['coca cola','kola','limonáda'], '2 l', 2000, 'ml', 31.9, 38.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Kofola', array['kofola','limonáda'], '4 x 0,33 l', 1320, 'ml', 44.9, 74.9, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Hello Džus 100%', array['džus','pomerančový džus'], '1 l', 1000, 'ml', 29.9, null, null, '2026-12-28', '2027-01-05'),
  ('kaufland', 'Staropramen Ležák', array['pivo','ležák'], '0,5 l plech', 500, 'ml', 15.9, 25.9, null, '2026-12-28', '2027-01-05')
on conflict (shop, name, pack, valid_from) do nothing;

notify pgrst, 'reload schema';
