// Nákup podle oddělení a našeptávač (uživatel 30. 12. 2026). Vše v zařízení, bez AI: běžné věci v jazyce apky, podle nich se pozná oddělení.
// Co slovník nezná, je v „Ostatním“. Stejný slovník napovídá při psaní.
export const AISLES = ["produce", "bakery", "dairy", "meat", "frozen", "pantry", "sweets", "drinks", "home", "pet", "other"];

const L = s => s.split(",");
const WORDS = {
  cs: {
    produce: L("jablka,banány,pomeranče,mandarinky,citron,hrušky,hrozny,jahody,borůvky,maliny,broskve,meloun,kiwi,ananas,avokádo,rajčata,okurka,paprika,papriky,brambory,cibule,cibulka,česnek,mrkev,petržel,celer,kapusta,zelí,květák,brokolice,salát,špenát,ředkvičky,cuketa,lilek,dýně,houby,žampiony,pórek,zázvor,bylinky,ovoce,zelenina"),
    bakery: L("chleba,chléb,rohlíky,housky,bageta,toastový chléb,toustový chléb,koláče,vánočka,koblihy,buchty,croissant,pečivo,tortilly,strouhanka"),
    dairy: L("mléko,máslo,sýr,jogurt,jogurty,vejce,vajíčka,smetana,šlehačka,tvaroh,eidam,gouda,mozzarella,parmezán,kefír,podmáslí,žervé,lučina,rama,margarín,hermelín,droždí,pomazánka,pomazánkové máslo"),
    meat: L("maso,kuře,kuřecí,hovězí,vepřové,krůtí,mleté maso,šunka,salám,párky,klobása,klobásy,slanina,špekáčky,paštika,ryba,ryby,losos,tuňák čerstvý,řízky,játra"),
    frozen: L("zmrzlina,mražená zelenina,mražený hrášek,hranolky,mražená pizza,pizza,rybí prsty,nanuky,mražené ovoce"),
    pantry: L("mouka,cukr,sůl,rýže,těstoviny,špagety,olej,ocet,čočka,fazole,cizrna,hrách,müsli,vločky,ovesné vločky,kečup,hořčice,majonéza,tatarka,protlak,polévka,vývar,konzerva,tuňák,kukuřice,koření,pepř,skořice,med,džem,marmeláda,nutella,kakao,vanilkový cukr,prášek do pečiva,jedlá soda,knedlíky,kuskus,ořechy,olivy,sójová omáčka"),
    sweets: L("čokoláda,sušenky,bonbony,chipsy,brambůrky,tyčinky,oplatky,lízátka,žvýkačky,křupky,popcorn,krekry"),
    drinks: L("voda,minerálka,džus,limonáda,kola,cola,pivo,víno,káva,čaj,sirup,mošt,energetický nápoj,rum"),
    home: L("toaletní papír,papírové kapesníky,kapesníky,utěrky,mýdlo,šampon,sprchový gel,zubní pasta,kartáček na zuby,deodorant,prací prášek,prací gel,aviváž,jar,saponát,tablety do myčky,houbičky,pytle do koše,pytle na odpadky,savo,čistič,alobal,papír na pečení,pečicí papír,potravinová fólie,vložky,tampony,plenky,pleny,vlhčené ubrousky,ubrousky,krém,žiletky,vata,baterie,žárovka,svíčky"),
    pet: L("granule,konzerva pro psa,konzerva pro kočku,kapsičky pro kočku,kočkolit,podestýlka,pamlsky"),
  },
  sk: {
    produce: L("jablká,banány,pomaranče,mandarínky,citrón,hrušky,hrozno,jahody,čučoriedky,maliny,broskyne,melón,kiwi,ananás,avokádo,paradajky,uhorka,paprika,zemiaky,cibuľa,cesnak,mrkva,petržlen,zeler,kapusta,kel,karfiol,brokolica,šalát,špenát,reďkovky,cuketa,baklažán,tekvica,huby,šampiňóny,pór,zázvor,ovocie,zelenina"),
    bakery: L("chlieb,rožky,žemle,bageta,toastový chlieb,koláče,vianočka,šišky,buchty,croissant,pečivo,tortilly,strúhanka"),
    dairy: L("mlieko,maslo,syr,jogurt,jogurty,vajcia,vajíčka,smotana,šľahačka,tvaroh,eidam,gouda,mozzarella,parmezán,bryndza,kefír,cmar,margarín,droždie,nátierka"),
    meat: L("mäso,kurča,kuracie,hovädzie,bravčové,morčacie,mleté mäso,šunka,saláma,párky,klobása,klobásy,slanina,paštéta,ryba,ryby,losos,rezne,pečeň"),
    frozen: L("zmrzlina,mrazená zelenina,mrazený hrášok,hranolky,mrazená pizza,pizza,rybie prsty,nanuky,mrazené ovocie"),
    pantry: L("múka,cukor,soľ,ryža,cestoviny,špagety,olej,ocot,šošovica,fazuľa,cícer,hrach,müsli,vločky,ovsené vločky,kečup,horčica,majonéza,tatárska omáčka,pretlak,polievka,vývar,konzerva,tuniak,kukurica,korenie,škorica,med,džem,lekvár,nutella,kakao,vanilkový cukor,prášok do pečiva,sóda bikarbóna,knedľa,kuskus,orechy,olivy"),
    sweets: L("čokoláda,sušienky,keksíky,cukríky,čipsy,tyčinky,oblátky,lízanky,žuvačky,chrumky,popcorn,krekry"),
    drinks: L("voda,minerálka,džús,limonáda,kola,cola,kofola,pivo,víno,káva,čaj,sirup,mušt"),
    home: L("toaletný papier,vreckovky,utierky,mydlo,šampón,sprchový gél,zubná pasta,zubná kefka,dezodorant,prací prášok,prací gél,aviváž,jar,tablety do umývačky,hubky,vrecia do koša,vrecia na odpad,savo,čistič,alobal,papier na pečenie,potravinová fólia,vložky,tampóny,plienky,vlhčené obrúsky,servítky,krém,žiletky,vata,baterky,žiarovka,sviečky"),
    pet: L("granule,konzerva pre psa,konzerva pre mačku,kapsičky pre mačku,podstielka,maškrty"),
  },
  en: {
    produce: L("apples,bananas,oranges,mandarins,lemon,lemons,pears,grapes,strawberries,blueberries,raspberries,peaches,melon,kiwi,pineapple,avocado,tomatoes,cucumber,peppers,potatoes,onions,garlic,carrots,parsley,celery,cabbage,cauliflower,broccoli,lettuce,salad,spinach,radishes,courgette,zucchini,aubergine,eggplant,pumpkin,mushrooms,leek,ginger,fruit,vegetables,herbs"),
    bakery: L("bread,rolls,buns,baguette,toast,bagels,muffins,croissants,cake,wraps,tortillas,breadcrumbs"),
    dairy: L("milk,butter,cheese,yogurt,yoghurt,eggs,cream,sour cream,cottage cheese,cream cheese,cheddar,mozzarella,parmesan,margarine,yeast"),
    meat: L("meat,chicken,beef,pork,turkey,minced meat,ground beef,mince,ham,salami,sausages,bacon,fish,salmon,steak,shrimp,prawns"),
    frozen: L("ice cream,frozen vegetables,frozen peas,chips frozen,french fries,frozen pizza,pizza,fish fingers,frozen fruit"),
    pantry: L("flour,sugar,salt,rice,pasta,spaghetti,oil,olive oil,vinegar,lentils,beans,chickpeas,cereal,oats,ketchup,mustard,mayonnaise,tomato paste,soup,stock,canned tomatoes,tuna,corn,spices,pepper,cinnamon,honey,jam,peanut butter,cocoa,baking powder,baking soda,nuts,olives,soy sauce"),
    sweets: L("chocolate,biscuits,cookies,sweets,candy,crisps,chips,crackers,popcorn,chewing gum,lollipops,cereal bars"),
    drinks: L("water,sparkling water,juice,orange juice,lemonade,coke,beer,wine,coffee,tea,squash,soda"),
    home: L("toilet paper,tissues,paper towels,kitchen roll,soap,shampoo,shower gel,toothpaste,toothbrush,deodorant,washing powder,laundry detergent,fabric softener,washing-up liquid,dish soap,dishwasher tablets,sponges,bin bags,trash bags,bleach,cleaner,foil,baking paper,cling film,pads,tampons,nappies,diapers,wet wipes,wipes,napkins,cream for hands,razors,cotton wool,batteries,light bulb,candles"),
    pet: L("dog food,cat food,cat litter,dog treats,pet food"),
  },
  pl: {
    produce: L("jabłka,banany,pomarańcze,mandarynki,cytryna,gruszki,winogrona,truskawki,borówki,maliny,brzoskwinie,arbuz,kiwi,ananas,awokado,pomidory,ogórek,ogórki,papryka,ziemniaki,cebula,czosnek,marchew,marchewka,pietruszka,seler,kapusta,kalafior,brokuły,sałata,szpinak,rzodkiewka,cukinia,bakłażan,dynia,pieczarki,por,imbir,owoce,warzywa"),
    bakery: L("chleb,bułki,bagietka,chleb tostowy,drożdżówka,pączki,rogaliki,ciasto,tortilla,bułka tarta"),
    dairy: L("mleko,masło,ser,ser żółty,jogurt,jogurty,jajka,śmietana,śmietanka,twaróg,mozzarella,parmezan,kefir,maślanka,serek,margaryna,drożdże"),
    meat: L("mięso,kurczak,wołowina,wieprzowina,indyk,mięso mielone,szynka,salami,parówki,kiełbasa,boczek,pasztet,ryba,ryby,łosoś,schab"),
    frozen: L("lody,mrożone warzywa,mrożony groszek,frytki,pizza mrożona,pizza,paluszki rybne,pierogi mrożone,mrożone owoce"),
    pantry: L("mąka,cukier,sól,ryż,makaron,spaghetti,olej,oliwa,ocet,soczewica,fasola,ciecierzyca,groch,kasza,musli,płatki owsiane,płatki,ketchup,musztarda,majonez,koncentrat pomidorowy,zupa,bulion,tuńczyk,kukurydza,przyprawy,pieprz,cynamon,miód,dżem,nutella,kakao,cukier wanilinowy,proszek do pieczenia,soda oczyszczona,orzechy,oliwki"),
    sweets: L("czekolada,ciastka,cukierki,chipsy,paluszki,wafelki,lizaki,guma do żucia,chrupki,popcorn,krakersy,batony"),
    drinks: L("woda,sok,lemoniada,cola,piwo,wino,kawa,herbata,syrop"),
    home: L("papier toaletowy,chusteczki,ręczniki papierowe,mydło,szampon,żel pod prysznic,pasta do zębów,szczoteczka do zębów,dezodorant,proszek do prania,płyn do prania,płyn do płukania,płyn do naczyń,tabletki do zmywarki,gąbki,worki na śmieci,środek czyszczący,folia aluminiowa,papier do pieczenia,folia spożywcza,podpaski,tampony,pieluchy,chusteczki nawilżane,serwetki,krem,maszynki,wata,baterie,żarówka,świeczki"),
    pet: L("karma dla psa,karma dla kota,żwirek,karma,przysmaki"),
  },
  de: {
    produce: L("Äpfel,Apfel,Bananen,Orangen,Mandarinen,Zitronen,Zitrone,Birnen,Trauben,Erdbeeren,Heidelbeeren,Himbeeren,Pfirsiche,Melone,Kiwi,Ananas,Avocado,Tomaten,Gurke,Paprika,Kartoffeln,Zwiebeln,Knoblauch,Karotten,Möhren,Petersilie,Sellerie,Kohl,Blumenkohl,Brokkoli,Salat,Spinat,Radieschen,Zucchini,Aubergine,Kürbis,Champignons,Pilze,Lauch,Ingwer,Obst,Gemüse,Kräuter"),
    bakery: L("Brot,Brötchen,Semmeln,Baguette,Toast,Toastbrot,Brezeln,Croissants,Kuchen,Wraps,Semmelbrösel,Paniermehl"),
    dairy: L("Milch,Butter,Käse,Joghurt,Eier,Sahne,Schmand,Saure Sahne,Quark,Frischkäse,Gouda,Mozzarella,Parmesan,Margarine,Hefe,Buttermilch"),
    meat: L("Fleisch,Hähnchen,Rindfleisch,Schweinefleisch,Pute,Hackfleisch,Schinken,Salami,Würstchen,Wurst,Bratwurst,Speck,Leberwurst,Fisch,Lachs,Schnitzel"),
    frozen: L("Eis,Tiefkühlgemüse,Tiefkühlerbsen,Pommes,Tiefkühlpizza,Pizza,Fischstäbchen,Tiefkühlobst"),
    pantry: L("Mehl,Zucker,Salz,Reis,Nudeln,Spaghetti,Öl,Olivenöl,Essig,Linsen,Bohnen,Kichererbsen,Müsli,Haferflocken,Ketchup,Senf,Mayonnaise,Tomatenmark,Suppe,Brühe,Thunfisch,Mais,Gewürze,Pfeffer,Zimt,Honig,Marmelade,Nutella,Kakao,Vanillezucker,Backpulver,Natron,Nüsse,Oliven,Sojasauce,Knödel"),
    sweets: L("Schokolade,Kekse,Bonbons,Chips,Salzstangen,Waffeln,Lutscher,Kaugummi,Popcorn,Cracker,Gummibärchen,Müsliriegel"),
    drinks: L("Wasser,Mineralwasser,Saft,Apfelsaft,Orangensaft,Limonade,Cola,Bier,Wein,Kaffee,Tee,Sirup"),
    home: L("Toilettenpapier,Klopapier,Taschentücher,Küchenrolle,Seife,Shampoo,Duschgel,Zahnpasta,Zahnbürste,Deo,Waschpulver,Waschmittel,Weichspüler,Spülmittel,Spülmaschinentabs,Schwämme,Müllbeutel,Reiniger,Alufolie,Backpapier,Frischhaltefolie,Binden,Tampons,Windeln,Feuchttücher,Servietten,Creme,Rasierklingen,Watte,Batterien,Glühbirne,Kerzen"),
    pet: L("Hundefutter,Katzenfutter,Katzenstreu,Leckerlis,Tierfutter"),
  },
  es: {
    produce: L("manzanas,plátanos,naranjas,mandarinas,limón,limones,peras,uvas,fresas,arándanos,melocotones,melón,sandía,kiwi,piña,aguacate,tomates,pepino,pimientos,patatas,cebollas,cebolla,ajo,zanahorias,perejil,apio,col,coliflor,brócoli,lechuga,ensalada,espinacas,calabacín,berenjena,calabaza,champiñones,puerro,jengibre,fruta,verdura"),
    bakery: L("pan,barra de pan,pan de molde,bollos,cruasanes,magdalenas,tortillas de trigo,pan rallado,pastel"),
    dairy: L("leche,mantequilla,queso,yogur,yogures,huevos,nata,requesón,queso crema,mozzarella,parmesano,margarina,levadura"),
    meat: L("carne,pollo,ternera,cerdo,pavo,carne picada,jamón,salami,salchichas,chorizo,beicon,pescado,salmón,gambas,merluza"),
    frozen: L("helado,verdura congelada,guisantes congelados,patatas fritas congeladas,pizza congelada,pizza,palitos de pescado"),
    pantry: L("harina,azúcar,sal,arroz,pasta,espaguetis,aceite,aceite de oliva,vinagre,lentejas,alubias,garbanzos,cereales,avena,kétchup,mostaza,mayonesa,tomate frito,sopa,caldo,atún,maíz,especias,pimienta,canela,miel,mermelada,cacao,nueces,frutos secos,aceitunas"),
    sweets: L("chocolate,galletas,caramelos,patatas fritas,chicles,palomitas,golosinas,barritas"),
    drinks: L("agua,agua con gas,zumo,limonada,cola,refresco,cerveza,vino,café,té,infusión"),
    home: L("papel higiénico,pañuelos,papel de cocina,jabón,champú,gel de ducha,pasta de dientes,cepillo de dientes,desodorante,detergente,suavizante,lavavajillas,pastillas para el lavavajillas,estropajos,bolsas de basura,lejía,limpiador,papel de aluminio,papel de horno,film transparente,compresas,tampones,pañales,toallitas,servilletas,crema,cuchillas,algodón,pilas,bombilla,velas"),
    pet: L("comida para perro,comida para gato,pienso,arena para gatos"),
  },
  fr: {
    produce: L("pommes,bananes,oranges,mandarines,clémentines,citron,citrons,poires,raisin,fraises,myrtilles,framboises,pêches,melon,kiwi,ananas,avocat,tomates,concombre,poivrons,pommes de terre,oignons,ail,carottes,persil,céleri,chou,chou-fleur,brocoli,salade,épinards,radis,courgettes,aubergine,potiron,champignons,poireaux,gingembre,fruits,légumes"),
    bakery: L("pain,baguette,pain de mie,croissants,brioche,petits pains,gâteau,tortillas,chapelure"),
    dairy: L("lait,beurre,fromage,yaourts,yaourt,œufs,oeufs,crème fraîche,crème,fromage blanc,fromage râpé,mozzarella,parmesan,margarine,levure"),
    meat: L("viande,poulet,bœuf,boeuf,porc,dinde,viande hachée,steak haché,jambon,saucisson,saucisses,lardons,pâté,poisson,saumon,crevettes"),
    frozen: L("glace,glaces,légumes surgelés,petits pois surgelés,frites,pizza surgelée,pizza,bâtonnets de poisson"),
    pantry: L("farine,sucre,sel,riz,pâtes,spaghettis,huile,huile d'olive,vinaigre,lentilles,haricots,pois chiches,céréales,flocons d'avoine,ketchup,moutarde,mayonnaise,sauce tomate,soupe,bouillon,thon,maïs,épices,poivre,cannelle,miel,confiture,cacao,sucre vanillé,levure chimique,noix,olives"),
    sweets: L("chocolat,biscuits,bonbons,chips,chewing-gum,popcorn,gâteaux apéritif,barres de céréales"),
    drinks: L("eau,eau gazeuse,jus,jus d'orange,limonade,coca,bière,vin,café,thé,sirop"),
    home: L("papier toilette,mouchoirs,essuie-tout,savon,shampoing,gel douche,dentifrice,brosse à dents,déodorant,lessive,adoucissant,liquide vaisselle,tablettes lave-vaisselle,éponges,sacs poubelle,javel,nettoyant,papier aluminium,papier cuisson,film alimentaire,serviettes hygiéniques,tampons,couches,lingettes,serviettes,rasoirs,coton,piles,ampoule,bougies"),
    pet: L("croquettes,pâtée pour chat,pâtée pour chien,litière"),
  },
  it: {
    produce: L("mele,banane,arance,mandarini,limone,limoni,pere,uva,fragole,mirtilli,lamponi,pesche,melone,anguria,kiwi,ananas,avocado,pomodori,cetriolo,peperoni,patate,cipolle,cipolla,aglio,carote,prezzemolo,sedano,cavolo,cavolfiore,broccoli,insalata,spinaci,ravanelli,zucchine,melanzane,zucca,funghi,porri,zenzero,frutta,verdura,basilico"),
    bakery: L("pane,panini,baguette,pancarrè,cornetti,focaccia,torta,piadine,pangrattato"),
    dairy: L("latte,burro,formaggio,yogurt,uova,panna,ricotta,mozzarella,parmigiano,stracchino,margarina,lievito"),
    meat: L("carne,pollo,manzo,maiale,tacchino,carne macinata,macinato,prosciutto,salame,salsicce,wurstel,pancetta,mortadella,pesce,salmone,gamberi"),
    frozen: L("gelato,verdure surgelate,piselli surgelati,patatine surgelate,pizza surgelata,pizza,bastoncini di pesce"),
    pantry: L("farina,zucchero,sale,riso,pasta,spaghetti,olio,olio d'oliva,aceto,lenticchie,fagioli,ceci,cereali,avena,ketchup,senape,maionese,passata,pelati,zuppa,brodo,dado,tonno,mais,spezie,pepe,cannella,miele,marmellata,nutella,cacao,lievito per dolci,noci,olive"),
    sweets: L("cioccolato,cioccolata,biscotti,caramelle,patatine,gomme da masticare,popcorn,cracker,merendine"),
    drinks: L("acqua,acqua frizzante,succo,limonata,coca,birra,vino,caffè,tè,the,sciroppo"),
    home: L("carta igienica,fazzoletti,carta da cucina,scottex,sapone,shampoo,bagnoschiuma,dentifricio,spazzolino,deodorante,detersivo,ammorbidente,detersivo piatti,pastiglie lavastoviglie,spugne,sacchi spazzatura,candeggina,detergente,carta stagnola,carta forno,pellicola,assorbenti,tamponi,pannolini,salviette,tovaglioli,crema,rasoi,cotone,pile,lampadina,candele"),
    pet: L("crocchette,cibo per cani,cibo per gatti,lettiera"),
  },
  pt: {
    produce: L("maçã,maçãs,bananas,banana,laranja,laranjas,mexerica,tangerina,limão,pera,uva,morango,mirtilo,pêssego,melão,melancia,kiwi,abacaxi,abacate,mamão,manga,tomate,pepino,pimentão,batata,batatas,cebola,alho,cenoura,salsinha,cheiro-verde,couve,repolho,couve-flor,brócolis,alface,salada,espinafre,rabanete,abobrinha,berinjela,abóbora,cogumelos,alho-poró,gengibre,mandioca,frutas,verduras,legumes"),
    bakery: L("pão,pães,pão de forma,pão francês,baguete,croissant,bolo,torrada,farinha de rosca"),
    dairy: L("leite,manteiga,queijo,iogurte,ovos,creme de leite,requeijão,cream cheese,mussarela,parmesão,margarina,fermento"),
    meat: L("carne,frango,carne moída,porco,peru,presunto,salame,salsicha,linguiça,bacon,peixe,salmão,camarão,mortadela"),
    frozen: L("sorvete,legumes congelados,ervilha congelada,batata frita congelada,pizza congelada,pizza,pão de queijo,nuggets"),
    pantry: L("farinha,açúcar,sal,arroz,feijão,macarrão,espaguete,óleo,azeite,vinagre,lentilha,grão-de-bico,cereal,aveia,granola,ketchup,mostarda,maionese,molho de tomate,extrato de tomate,sopa,caldo,atum,milho,temperos,pimenta,canela,mel,geleia,cacau,achocolatado,fermento em pó,nozes,castanhas,azeitonas,leite condensado"),
    sweets: L("chocolate,biscoito,bolacha,balas,salgadinho,batata chips,chiclete,pipoca,barrinha de cereal"),
    drinks: L("água,água com gás,suco,limonada,refrigerante,coca,cerveja,vinho,café,chá"),
    home: L("papel higiênico,lenços de papel,papel toalha,sabonete,xampu,shampoo,pasta de dente,escova de dentes,desodorante,sabão em pó,amaciante,detergente,esponja,saco de lixo,água sanitária,desinfetante,papel alumínio,papel manteiga,filme plástico,absorvente,fraldas,lenços umedecidos,guardanapos,creme,lâmina de barbear,algodão,pilhas,lâmpada,velas"),
    pet: L("ração,ração para gato,ração para cachorro,areia para gato,petiscos"),
  },
  tr: {
    produce: L("elma,muz,portakal,mandalina,limon,armut,üzüm,çilek,yaban mersini,şeftali,kavun,karpuz,kivi,ananas,avokado,domates,salatalık,biber,patates,soğan,sarımsak,havuç,maydanoz,dereotu,kereviz,lahana,karnabahar,brokoli,marul,salata,ıspanak,turp,kabak,patlıcan,mantar,pırasa,zencefil,meyve,sebze"),
    bakery: L("ekmek,simit,poğaça,baget,tost ekmeği,kruvasan,kek,lavaş,galeta unu"),
    dairy: L("süt,tereyağı,peynir,beyaz peynir,kaşar,yoğurt,yumurta,krema,kaymak,labne,ayran,margarin,maya"),
    meat: L("et,tavuk,dana eti,kıyma,hindi,salam,sucuk,sosis,pastırma,balık,somon,karides,köfte"),
    frozen: L("dondurma,donmuş sebze,donmuş bezelye,donmuş patates,donmuş pizza,pizza"),
    pantry: L("un,şeker,tuz,pirinç,bulgur,makarna,spagetti,ayçiçek yağı,zeytinyağı,sıvı yağ,sirke,mercimek,fasulye,nohut,mısır gevreği,yulaf,ketçap,hardal,mayonez,salça,çorba,et suyu,ton balığı,mısır,baharat,karabiber,tarçın,bal,reçel,pekmez,tahin,kakao,vanilya,kabartma tozu,karbonat,ceviz,fındık,zeytin"),
    sweets: L("çikolata,bisküvi,kurabiye,cips,sakız,patlamış mısır,kraker,gofret,şekerleme"),
    drinks: L("su,maden suyu,meyve suyu,limonata,kola,gazoz,bira,şarap,kahve,çay"),
    home: L("tuvalet kağıdı,peçete,kağıt havlu,mendil,sabun,şampuan,duş jeli,diş macunu,diş fırçası,deodorant,çamaşır deterjanı,deterjan,yumuşatıcı,bulaşık deterjanı,bulaşık tableti,sünger,çöp poşeti,çamaşır suyu,temizleyici,alüminyum folyo,pişirme kağıdı,streç film,ped,bebek bezi,ıslak mendil,krem,jilet,pamuk,pil,ampul,mum"),
    pet: L("kedi maması,köpek maması,kedi kumu,mama"),
  },
  ar: {
    produce: L("تفاح,موز,برتقال,يوسفي,ليمون,كمثرى,عنب,فراولة,خوخ,بطيخ,شمام,كيوي,أناناس,أفوكادو,مانجو,تمر,طماطم,خيار,فلفل رومي,بطاطس,بطاطا,بصل,ثوم,جزر,بقدونس,كزبرة,نعناع,كرفس,ملفوف,قرنبيط,بروكلي,خس,سلطة,سبانخ,فجل,كوسا,باذنجان,قرع,فطر,زنجبيل,فواكه,خضار"),
    bakery: L("خبز,خبز توست,توست,صمون,كرواسون,كعك,فطائر,بقسماط"),
    dairy: L("حليب,زبدة,جبن,جبنة,زبادي,لبن,لبنة,بيض,قشطة,كريمة,موزاريلا,خميرة"),
    meat: L("لحم,دجاج,لحم مفروم,لحم بقر,لحم غنم,ديك رومي,مرتديلا,نقانق,سجق,سمك,سلمون,روبيان,كبدة"),
    frozen: L("آيس كريم,بوظة,خضار مجمدة,بازلاء مجمدة,بطاطس مجمدة,بيتزا مجمدة,بيتزا"),
    pantry: L("طحين,دقيق,سكر,ملح,أرز,رز,معكرونة,مكرونة,زيت,زيت زيتون,خل,عدس,فاصوليا,حمص,برغل,شوفان,كاتشب,خردل,مايونيز,معجون طماطم,شوربة,مرق,تونة,ذرة,بهارات,فلفل أسود,قرفة,عسل,مربى,طحينة,كاكاو,بيكنج باودر,مكسرات,زيتون"),
    sweets: L("شوكولاتة,بسكويت,حلوى,شيبس,علكة,فشار"),
    drinks: L("ماء,مياه,مياه غازية,عصير,كولا,قهوة,شاي"),
    home: L("ورق تواليت,مناديل,ورق مطبخ,صابون,شامبو,جل استحمام,معجون أسنان,فرشاة أسنان,مزيل عرق,مسحوق غسيل,منعم أقمشة,سائل جلي,إسفنج,أكياس قمامة,مبيض,منظف,ورق ألمنيوم,ورق خبز,فوط صحية,حفاضات,مناديل مبللة,كريم,شفرات,قطن,بطاريات,لمبة,شموع"),
    pet: L("طعام قطط,طعام كلاب,رمل قطط"),
  },
  hi: {
    produce: L("सेब,केला,केले,संतरा,संतरे,नींबू,नाशपाती,अंगूर,स्ट्रॉबेरी,आड़ू,तरबूज,खरबूजा,अनानास,एवोकाडो,आम,पपीता,टमाटर,खीरा,शिमला मिर्च,हरी मिर्च,आलू,प्याज,लहसुन,गाजर,धनिया,पुदीना,पत्ता गोभी,फूलगोभी,गोभी,ब्रोकली,पालक,मूली,लौकी,बैंगन,भिंडी,कद्दू,मशरूम,अदरक,फल,सब्ज़ी,सब्जी"),
    bakery: L("ब्रेड,पाव,बन,केक,रस्क,टोस्ट"),
    dairy: L("दूध,मक्खन,पनीर,चीज़,दही,अंडे,अंडा,क्रीम,मलाई,घी,छाछ,खमीर"),
    meat: L("मांस,चिकन,मटन,कीमा,सॉसेज,मछली,झींगा"),
    frozen: L("आइसक्रीम,फ्रोजन मटर,फ्रोजन सब्ज़ी,फ्रेंच फ्राइज़,पिज़्ज़ा"),
    pantry: L("आटा,मैदा,बेसन,सूजी,चीनी,गुड़,नमक,चावल,पास्ता,नूडल्स,तेल,सरसों का तेल,सिरका,दाल,राजमा,छोले,चना,पोहा,ओट्स,केचप,मेयोनीज़,सूप,मसाले,हल्दी,जीरा,लाल मिर्च,काली मिर्च,दालचीनी,शहद,जैम,अचार,पापड़,कोको,बेकिंग पाउडर,बादाम,काजू,मूंगफली"),
    sweets: L("चॉकलेट,बिस्कुट,टॉफ़ी,चिप्स,नमकीन,पॉपकॉर्न,मिठाई"),
    drinks: L("पानी,जूस,नींबू पानी,कोल्ड ड्रिंक,कॉफ़ी,चाय,चायपत्ती,शरबत"),
    home: L("टॉयलेट पेपर,टिशू,साबुन,शैम्पू,टूथपेस्ट,टूथब्रश,डियोड्रेंट,वॉशिंग पाउडर,डिटर्जेंट,बर्तन धोने का साबुन,स्पंज,कूड़े के थैले,फिनाइल,क्लीनर,एल्युमिनियम फॉयल,सैनिटरी पैड,डायपर,वेट वाइप्स,नैपकिन,क्रीम,रेज़र,रुई,बैटरी,बल्ब,मोमबत्ती,अगरबत्ती"),
    pet: L("कुत्ते का खाना,बिल्ली का खाना"),
  },
  id: {
    produce: L("apel,pisang,jeruk,lemon,jeruk nipis,pir,anggur,stroberi,melon,semangka,kiwi,nanas,alpukat,mangga,pepaya,tomat,mentimun,timun,paprika,cabai,cabe,kentang,bawang merah,bawang putih,bawang bombay,daun bawang,wortel,seledri,kol,kembang kol,brokoli,selada,bayam,kangkung,lobak,terong,labu,jamur,jahe,kunyit,buah,sayur"),
    bakery: L("roti,roti tawar,bolu,kue,croissant,tepung roti,tortilla"),
    dairy: L("susu,mentega,margarin,keju,yogurt,telur,krim,mozzarella,ragi"),
    meat: L("daging,ayam,daging sapi,daging giling,sosis,bakso,ham,ikan,salmon,udang,hati ayam"),
    frozen: L("es krim,sayur beku,kentang goreng beku,pizza beku,pizza,nugget"),
    pantry: L("tepung,tepung terigu,gula,garam,beras,mi,mi instan,pasta,spageti,minyak,minyak goreng,cuka,kacang,oat,sereal,kecap,saus sambal,saus tomat,sambal,mayones,sup,kaldu,santan,tuna,jagung,bumbu,merica,lada,kayu manis,madu,selai,cokelat bubuk,baking powder,tahu,tempe,kerupuk"),
    sweets: L("cokelat,biskuit,permen,keripik,wafer,permen karet,popcorn"),
    drinks: L("air,air mineral,jus,limun,soda,kopi,teh,sirup"),
    home: L("tisu toilet,tisu,tisu dapur,sabun,sampo,pasta gigi,sikat gigi,deodoran,deterjen,pewangi,sabun cuci piring,spons,kantong sampah,pemutih,pembersih lantai,aluminium foil,kertas roti,plastik wrap,pembalut,popok,tisu basah,krim,pisau cukur,kapas,baterai,lampu,lilin"),
    pet: L("makanan kucing,makanan anjing,pasir kucing"),
  },
  vi: {
    produce: L("táo,chuối,cam,quýt,chanh,lê,nho,dâu tây,đào,dưa hấu,dưa lưới,kiwi,dứa,bơ trái,xoài,đu đủ,cà chua,dưa chuột,dưa leo,ớt chuông,ớt,khoai tây,khoai lang,hành tây,hành lá,hành,tỏi,cà rốt,rau mùi,cần tây,bắp cải,súp lơ,bông cải,xà lách,rau muống,rau cải,củ cải,bí ngòi,cà tím,bí đỏ,nấm,gừng,sả,trái cây,hoa quả,rau"),
    bakery: L("bánh mì,bánh sừng bò,bánh bao,bánh ngọt,bột chiên xù"),
    dairy: L("sữa,bơ,phô mai,sữa chua,trứng,kem tươi,men nở"),
    meat: L("thịt,thịt gà,gà,thịt bò,thịt lợn,thịt heo,thịt xay,giò lụa,chả lụa,xúc xích,lạp xưởng,cá,cá hồi,tôm,mực,gan"),
    frozen: L("kem,rau củ đông lạnh,khoai tây chiên,pizza,há cảo đông lạnh"),
    pantry: L("bột mì,đường,muối,gạo,mì,mì gói,mì ý,bún,phở khô,miến,dầu ăn,dầu ô liu,giấm,đậu lăng,đậu xanh,đậu,yến mạch,ngũ cốc,tương cà,tương ớt,nước mắm,nước tương,xì dầu,mù tạt,sốt mayonnaise,súp,hạt nêm,cá ngừ hộp,ngô,gia vị,tiêu,quế,mật ong,mứt,bột ca cao,bột nở,lạc,đậu phộng,hạt điều,đậu phụ,nước cốt dừa"),
    sweets: L("sô cô la,bánh quy,kẹo,khoai tây lát,bim bim,snack,kẹo cao su,bỏng ngô"),
    drinks: L("nước,nước khoáng,nước cam,nước ép,nước chanh,nước ngọt,coca,bia,rượu vang,cà phê,trà,chè"),
    home: L("giấy vệ sinh,khăn giấy,giấy bếp,xà phòng,dầu gội,sữa tắm,kem đánh răng,bàn chải đánh răng,lăn khử mùi,bột giặt,nước giặt,nước xả vải,nước rửa chén,nước rửa bát,miếng rửa bát,túi rác,thuốc tẩy,nước lau sàn,giấy bạc,giấy nướng,màng bọc thực phẩm,băng vệ sinh,tã,bỉm,khăn ướt,kem dưỡng,dao cạo,bông,pin,bóng đèn,nến"),
    pet: L("thức ăn cho chó,thức ăn cho mèo,cát vệ sinh cho mèo"),
  },
  uk: {
    produce: L("яблука,банани,апельсини,мандарини,лимон,груші,виноград,полуниця,чорниця,малина,персики,диня,кавун,ківі,ананас,авокадо,помідори,томати,огірок,огірки,перець болгарський,картопля,цибуля,часник,морква,петрушка,кріп,селера,капуста,цвітна капуста,броколі,салат,шпинат,редиска,кабачок,баклажан,гарбуз,гриби,печериці,порей,буряк,імбир,зелень,фрукти,овочі"),
    bakery: L("хліб,батон,булочки,багет,хліб для тостів,лаваш,рогалики,круасан,пиріжки,торт,паляниця,тортильї,панірувальні сухарі"),
    dairy: L("молоко,масло,вершкове масло,сир,твердий сир,кисломолочний сир,йогурт,яйця,сметана,вершки,кефір,ряжанка,моцарела,пармезан,бринза,маргарин,дріжджі,сирки"),
    meat: L("м’ясо,курка,куряче філе,яловичина,свинина,індичка,фарш,шинка,салямі,ковбаса,сосиски,сардельки,сало,бекон,паштет,риба,лосось,оселедець,креветки,печінка,котлети"),
    frozen: L("морозиво,заморожені овочі,заморожений горошок,картопля фрі,заморожена піца,піца,рибні палички,вареники,пельмені,заморожені ягоди"),
    pantry: L("борошно,цукор,сіль,рис,гречка,макарони,спагеті,олія,оливкова олія,оцет,сочевиця,квасоля,нут,горох,крупа,пшоно,манка,мюслі,вівсянка,пластівці,кетчуп,гірчиця,майонез,томатна паста,суп,бульйон,консерви,тунець,кукурудза,спеції,перець мелений,чорний перець,кориця,мед,джем,варення,какао,ванільний цукор,розпушувач,сода,горіхи,оливки,соєвий соус"),
    sweets: L("шоколад,печиво,цукерки,чипси,вафлі,льодяники,жувальна гумка,попкорн,крекери,батончики,сухарики,пряники"),
    drinks: L("вода,мінеральна вода,мінералка,сік,лимонад,кола,пиво,вино,кава,чай,сироп,компот,квас"),
    home: L("туалетний папір,серветки,паперові рушники,паперові хусточки,мило,шампунь,гель для душу,зубна паста,зубна щітка,дезодорант,пральний порошок,гель для прання,кондиціонер для білизни,засіб для посуду,таблетки для посудомийки,губки,пакети для сміття,відбілювач,засіб для чищення,фольга,папір для випікання,харчова плівка,прокладки,тампони,підгузки,вологі серветки,крем,леза,вата,батарейки,лампочка,свічки"),
    pet: L("корм для собак,корм для котів,корм,наповнювач,ласощі"),
  },
};
// Kde je hlavní slovo názvu: „rajčatový protlak“ má podstatné jméno na konci, „jus d'orange“ na začátku
const HEAD_FIRST = ["es", "fr", "it", "pt", "ar", "id", "vi"];
// Co stojí za předložkou, je jen upřesnění („mléko do kávy“)
const PREP = {cs: "do,na,pro,k,ke,s,se,z,ze,bez,od", sk: "do,na,pre,k,ku,s,so,z,zo,bez,od", en: "for,with,without,from,of", pl: "do,na,dla,z,ze,bez,od", de: "für,mit,ohne,von,zum,zur", uk: "до,на,для,з,із,зі,без,від"};
const KEEP_MARKS = ["vi", "hi", "ar"]; // tady diakritika rozlišuje slova

const norm = (s, lang) => { const x = String(s || "").toLocaleLowerCase(lang).replace(/['’ʼ\-]/g, " "); return KEEP_MARKS.includes(lang) ? x.normalize("NFC") : x.replace(/ı/g, "i").replace(/ł/g, "l").replace(/œ/g, "oe").normalize("NFD").replace(/\p{M}/gu, ""); };
const tokens = (s, lang) => (norm(s, lang).match(/[\p{L}\p{M}]+/gu) || []).map(w => lang === "ar" && w.length > 4 ? w.replace(/^ال/, "") : w);
// Kmen bez koncové samohlásky, ať „mléka“ najdou „mléko“; krátká slova jen skoro přesně
const stem = (w, lang) => w.length < 5 || KEEP_MARKS.includes(lang) || ["id", "tr"].includes(lang) ? w : w.replace(/[aeiouyаеєиіоуюяь]+$/, "");
const fits = (tok, st) => tok === st || (tok.startsWith(st) && (st.length > 3 || tok.length <= st.length + 2));

const index = new Map();
function dict(lang){
  if (!index.has(lang)) index.set(lang, Object.entries(WORDS[lang] || {}).flatMap(([aisle, list]) => list.map(word => { const w = tokens(word, lang);
    return {aisle, word, first: w.map(x => x), w: w.map(x => stem(x, lang))}; })));
  return index.get(lang);
}
function look(name, lang){
  const all = tokens(name, lang), prep = (PREP[lang] || "").split(",").map(x => norm(x, lang));
  const cut = all.findIndex((x, i) => i > 0 && prep.includes(x)), main = cut < 0 ? all.length : cut, first = HEAD_FIRST.includes(lang);
  let best = null;
  for (const e of dict(lang)) for (let i = 0; i + e.w.length <= all.length; i++){
    if (!e.w.every((st, k) => fits(all[i + k], st))) continue;
    const s = [e.w.length, i < main ? 1 : 0, first ? -i : i, e.w.join("").length];
    const d = best ? s.map((x, k) => x - best.s[k]).find(Boolean) || 0 : 1;
    if (d > 0) best = {s, aisle: e.aisle};
  }
  return best?.aisle || "";
}
/** Oddělení, kam věc patří: podle jazyka apky, jinak podle blízkého jazyka a angličtiny, jinak "other" */
export function aisleOf(name, lang){
  for (const l of new Set([lang, ...(lang === "sk" ? ["cs"] : lang === "cs" ? ["sk"] : []), "en"])){ const a = WORDS[l] && look(name, l); if (a) return a; }
  return "other";
}
/** Rozdělí věci podle oddělení v pořadí obchodu, neznámé nakonec: [{aisle, items}]; name = jak z věci získat název */
export function byAisle(list, lang, name = x => x){
  const m = new Map();
  for (const x of list){ const a = aisleOf(name(x), lang); m.set(a, [...(m.get(a) || []), x]); }
  return AISLES.filter(a => m.has(a)).map(aisle => ({aisle, items: m.get(aisle)}));
}

const same = s => String(s || "").trim().replace(/\s+/g, " ").toLocaleLowerCase();
const nice = s => { const x = String(s || "").trim().replace(/\s+/g, " "); return x.charAt(0).toLocaleUpperCase() + x.slice(1); };
/** Co se kupuje pořád. bought = [{n: název, at: kdy naposledy (číslo)}], jeden záznam za každý nákup → názvy od nejčastějších, jen aspoň dvakrát koupené */
export function oftenBought(bought){
  const by = new Map();
  for (const b of bought){ const k = same(b.n); if (!k || k.length > 40) continue;
    const x = by.get(k) || {n: nice(b.n), c: 0, at: 0}; x.c++; if ((b.at || 0) >= x.at){ x.at = b.at || 0; x.n = nice(b.n); } by.set(k, x); }
  return [...by.values()].filter(x => x.c > 1).sort((a, b) => b.c - a.c || b.at - a.at).map(x => x.n);
}
/** Nápovědy: bez textu časté věci, při psaní nejdřív dřív koupené a pak slovník. skip = co už v seznamu je */
export function suggest(text, {often = [], past = [], skip = [], lang = "cs", max = 8} = {}){
  const q = norm(String(text || "").split(/[,;\n]/).pop().trim(), lang).trim(), off = new Set(skip.map(same)), out = [], seen = new Set();
  const add = n => { const k = same(n); if (!seen.has(k) && !off.has(k) && out.length < max){ seen.add(k); out.push(nice(n)); } };
  if (!q){ often.forEach(add); return out; }
  if (q.length < 2) { often.filter(n => norm(n, lang).startsWith(q)).forEach(add); return out; }
  for (const n of [...often, ...past, ...dict(lang).map(e => e.word)]) if (norm(n, lang).startsWith(q) && norm(n, lang) !== q) add(n);
  return out;
}
