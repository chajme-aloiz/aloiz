-- Aloiz: jazyk přihlašovacího e-mailu pro stávající účty. Spusťte celé v Supabase > SQL Editor > New query > Run.
-- Dá se spustit opakovaně, nic nesmaže. Zkopíruje jazyk z profilu k účtu; dál si ho aplikace hlídá sama.
update auth.users u
set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('aloiz_lang', p.lang)
from public.profiles p
where p.id = u.id and p.lang <> '' and coalesce(u.raw_user_meta_data->>'aloiz_lang', '') = '';
