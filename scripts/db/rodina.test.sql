-- Zkouška rodiny na čisté databázi: připojení, chůva, odebrání, odchod, zrušení účtu, spojení členů, střídavá péče, Auto bez tarifu.
-- Jen vymyšlené účty, na konci se vše vrátí (rollback). Spouští ji scripts/db/zkouska.sh.
\set QUIET 1
\pset format unaligned
\pset tuples_only on
begin;
create function pg_temp.mk(n text) returns uuid language plpgsql as $$ declare i uuid:=gen_random_uuid(); begin
 insert into auth.users(id,email,aud,role) values(i,n||'@zk.cz','authenticated','authenticated'); perform public.ensure_family(i);
 insert into children(id,user_id,name,color) values(n||'self',i,n,'#FB5555'); update family_members set self_child_id=n||'self' where user_id=i; return i; end $$;
create function pg_temp.as_(u uuid) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated')::text, true) $$;
create function pg_temp.fam(u uuid) returns uuid language sql as $$ select family_id from family_members where user_id=u $$;
create function pg_temp.chk(l text, ok boolean) returns void language plpgsql as $$ begin if ok is not true then raise exception 'NEPROŠLO: %', l; end if; raise notice 'OK %', l; end $$;
create function pg_temp.data(n text, u uuid) returns void language plpgsql as $$ declare s uuid; c uuid; h uuid; begin
 insert into children(id,user_id,name,color) values(n||'kid',u,n||'kid','#CEE472');
 insert into sources(user_id,kind) values(u,'text') returning id into s;
 insert into items(id,user_id,child_id,type,title,source_id,remind) values(n||'i',u,n||'kid','ukol','spol',s,'day');
 insert into items(id,user_id,child_id,type,title,is_private) values(n||'p',u,n||'self','ukol','soukr',true);
 insert into cars(user_id,name) values(u,n) returning id into c; insert into car_log(user_id,car_id,kind,km) values(u,c,'km',5);
 insert into receipts(user_id,shop) values(u,n); insert into subs(user_id,name) values(u,n); insert into polls(user_id,title,options) values(u,n,'["a","b"]');
 insert into trash(id,user_id,item) values(n||'t',u,'{"title":"x"}'),(n||'tp',u,'{"title":"x","is_private":true}');
 insert into family_docs(user_id,child_id,kind,valid_until) values(u,n||'kid','obcanka','2028-01-01');
 insert into pocket_accounts(user_id,child_id) values(u,n||'kid'); insert into pocket_moves(user_id,child_id,day,kind,amount,key) values(u,n||'kid','2026-12-01','pay',10,'a:1');
 insert into habits(user_id,child_id,name,is_private) values(u,n||'kid','h',false); insert into habits(user_id,child_id,name,is_private) values(u,n||'self','hp',true) returning id into h; insert into habit_days(user_id,habit_id,day,n) values(u,h,'2026-12-01',1);
 insert into expenses(user_id,family_id,day,src,key,private,data) values(u,pg_temp.fam(u),'2026-12-01','csv','k1',false,'x'),(u,pg_temp.fam(u),'2026-12-01','manual',null,true,'x');
 insert into expense_rules(user_id,family_id,key,data) values(u,pg_temp.fam(u),'cats:'||pg_temp.fam(u),'c'),(u,pg_temp.fam(u),'limit:'||pg_temp.fam(u),'l');
end $$;
-- počet řádků podle tabulky
create function pg_temp.cnt(col text, v uuid) returns text language plpgsql as $$ declare t text; r text:=''; n int; begin
 for t in select public.family_tables(true) order by 1 loop execute format('select count(*) from %I where %I=$1',t,col) into n using v; if n>0 then r:=r||t||':'||n||' '; end if; end loop; return r; end $$;
create temp table u as select pg_temp.mk('a') a, pg_temp.mk('b') b, pg_temp.mk('c') c, pg_temp.mk('d') d;
select pg_temp.data('a',a), pg_temp.data('b',b), pg_temp.data('c',c) from u;
select set_config('t.fa',pg_temp.fam(a)::text,true),set_config('t.fc',pg_temp.fam(c)::text,true) from u;
insert into family_invites(token,family_id,created_by,role,kids) select x, pg_temp.fam(a), a, r, '{}'::text[] from u, (values('t1','full'),('t2','read'),('t3','full')) v(x,r);
\echo -- B se připojí naplno
select 'B před: '||pg_temp.cnt('family_id',pg_temp.fam(b)) from u;
select pg_temp.as_(b) from u; select join_family('t1') is not null;
select 'rodina A po: '||pg_temp.cnt('family_id',pg_temp.fam(a)) from u;
select key from expense_rules where family_id=current_setting('t.fa')::uuid; select key,private from expenses where family_id=current_setting('t.fa')::uuid;
\echo -- C (chůva) jen čtení
select pg_temp.as_(c) from u; select join_family('t2') is not null;
select 'C odložená: '||pg_temp.cnt('family_id',current_setting('t.fc')::uuid);
select pg_temp.chk('C v rodině A jako čtení', family_id=current_setting('t.fa')::uuid and role='read' and self_child_id<>'cself' and home_self='cself') from family_members,u where user_id=c;
insert into items(id,user_id,child_id,type,title) select 'skola',c,'ckid','ukol','ze školy' from u;
select pg_temp.chk('záznam dítěte chůvy jde domů', family_id=current_setting('t.fc')::uuid) from items where id='skola';
\echo -- odebrat C
select pg_temp.as_(a) from u; select remove_member(c) from u;
select pg_temp.chk('C zpět doma', family_id=current_setting('t.fc')::uuid and role='full' and self_child_id='cself' and home_family is null) from family_members,u where user_id=c;
\echo -- B odejde
select pg_temp.as_(b) from u; select leave_family() is not null;
select 'B po odchodu: '||pg_temp.cnt('family_id',pg_temp.fam(b)) from u; select 'B vlastní: '||pg_temp.cnt('user_id',b) from u;
select pg_temp.chk('připomínka B má A', remind_user_id=a) from items,u where id='bi';
select pg_temp.chk('B má nové Já', exists(select 1 from children x where x.id=m.self_child_id and x.family_id=m.family_id)) from family_members m,u where user_id=b;
select pg_temp.chk('soukromé u nového Já', i.child_id=m.self_child_id and i.family_id=m.family_id) from items i,family_members m,u where i.id='bp' and m.user_id=b;
\echo -- zrušení účtu B nesmí nic vzít
select 'A před: '||pg_temp.cnt('family_id',pg_temp.fam(a)) from u; select prepare_account_delete(b) from u; delete from auth.users using u where id=b; select 'A po:   '||pg_temp.cnt('family_id',pg_temp.fam(a)) from u;
\echo -- D naplno, A zruší účet
select pg_temp.as_(d) from u; select join_family('t3') is not null; select prepare_account_delete(a) from u;
select 'zbylo A: '||pg_temp.cnt('user_id',a) from u; delete from auth.users using u where id=a; select 'D: '||pg_temp.cnt('family_id',pg_temp.fam(d)) from u;
\echo -- spojení
select pg_temp.as_(d) from u; insert into pocket_accounts(user_id,child_id) select d,'dself' from u; insert into timetables(child_id) values('akid');
select merge_members('dself','akid'); select pg_temp.chk('spojení', (select count(*) from family_docs where child_id='dself')=1 and (select count(*) from habits where child_id='dself')=1 and (select count(*) from pocket_moves where child_id='dself')=1 and exists(select 1 from timetables where child_id='dself') and (select child_id from items where id='ai')='dself');
\echo -- odejde poslední plný, zbude čtení
insert into family_invites(token,family_id,created_by,role,kids) select 't4', pg_temp.fam(d), d, 'read', '{}'::text[] from u;
select pg_temp.as_(c) from u; select join_family('t4') is not null; select pg_temp.as_(d) from u; select pg_temp.chk('D si nechá rodinu, C domů', leave_family()=pg_temp.fam(d) and pg_temp.fam(c)=current_setting('t.fc')::uuid) from u;
\echo -- střídavá péče
insert into items(id,user_id,child_id,type,title,is_private) select 'cs',c,'ckid','ukol','soukr kid',true from u;
insert into family_invites(token,family_id,created_by,role,kids) select 't5', pg_temp.fam(c), c, 'coparent', array['ckid'] from u;
select pg_temp.as_(d) from u; select join_family('t5') is not null;
set local role authenticated; insert into items(id,user_id,child_id,type,title) values('dz',auth.uid(),'ckid','ukol','od D'); reset role;
set local role authenticated; update children set family_id=my_family(), name='Jméno' where id='ckid'; reset role;
select pg_temp.chk('dítě nejde odnést', family_id=current_setting('t.fc')::uuid) from children where id='ckid';
select prepare_account_delete(d) from u; 
select pg_temp.chk('C dostal kopii od D', (select count(*) from items where child_id='ckid' and title='od D' and family_id=current_setting('t.fc')::uuid)=1);
select pg_temp.chk('soukromé nejde do kopie', (select count(*) from items,u where title='soukr kid' and user_id=d)=0);
select pg_temp.chk('žádné sdílení', (select count(*) from child_shares where child_id='ckid')=0);
\echo -- Auto po konci tarifu: číst ano, přidávat ne
insert into module_access(user_id,car) select c,false from u; select pg_temp.as_(c) from u;
create function pg_temp.auto() returns boolean language plpgsql as $$ begin insert into cars(user_id,name) values(auth.uid(),'Nové'); return true; exception when insufficient_privilege then return false; end $$;
select pg_temp.chk('bez tarifu auto nepřidá', not pg_temp.auto());
update module_access set car=true from u where user_id=c; select pg_temp.chk('s tarifem auto přidá', pg_temp.auto());
\echo -- cizí účet nevidí nic
insert into auth.users(id,email,aud,role) values('00000000-0000-4000-8000-00000000000e','e@zk.cz','authenticated','authenticated'); select ensure_family('00000000-0000-4000-8000-00000000000e');
select pg_temp.as_('00000000-0000-4000-8000-00000000000e'); set local role authenticated;
do $$ begin if (select count(*) from items)+(select count(*) from sources)+(select count(*) from cars)+(select count(*) from receipts)+(select count(*) from family_docs) > 0 then raise exception 'NEPROŠLO: cizí účet něco vidí'; end if; raise notice 'OK cizí účet nevidí nic'; end $$;
reset role;
\echo -- cizí účet nezapíše ke členovi jiné rodiny, ani když zná jeho označení (nález 34)
create function pg_temp.zapis(i text, kid text, also text[]) returns boolean language plpgsql as $$ begin insert into items(id,user_id,child_id,also_ids,type,title) values(i,auth.uid(),kid,also,'ukol','x'); return true; exception when insufficient_privilege then return false; end $$;
create function pg_temp.presun(i text, kid text) returns boolean language plpgsql as $$ begin update items set child_id=kid where id=i; return true; exception when insufficient_privilege then return false; end $$;
do $$ begin execute format('grant usage on schema %I to authenticated', pg_my_temp_schema()::regnamespace::text); end $$;
set local role authenticated; insert into children(id,user_id,name,color) select 'ekid',auth.uid(),'E','#CEE472';
select pg_temp.chk('cizí dítě nejde', not pg_temp.zapis('e1','ckid','{}'));
select pg_temp.chk('cizí dítě nejde ani jako další', not pg_temp.zapis('e2','ekid',array['ckid']));
select pg_temp.chk('vlastní dítě jde', pg_temp.zapis('e3','ekid',array['ekid']));
select pg_temp.chk('bez člena jde', pg_temp.zapis('e4',null,'{}'));
select pg_temp.chk('přesun k cizímu dítěti nejde', not pg_temp.presun('e3','ckid'));
reset role;
rollback;
