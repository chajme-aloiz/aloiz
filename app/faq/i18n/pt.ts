// Časté otázky – pt (brazilská portugalština, překlad 17. 12. 2026; má pročíst rodilý mluvčí)
import type { FaqCat } from "../data";

const FAQ: FaqCat[] = [
 {
  "id": "aloiz",
  "title": "O que é o Aloiz e o que ele faz",
  "items": [
   {
    "id": "co-je-aloiz",
    "q": "O que é o Aloiz?",
    "a": [
     "O Aloiz é um ajudante para a vida escolar e familiar. Mande para ele a foto de um bilhete, um print, um e-mail da escola, uma mensagem ou um áudio, e ele separa o que acontece quando, quem precisa estar onde e o que precisa ser providenciado. Ele anota tudo em um calendário e em uma lista de tarefas para a família toda."
    ]
   },
   {
    "id": "pro-koho-je",
    "q": "Para quem é?",
    "a": [
     "Para pais de crianças na creche e na escola, e para todos que ajudam: parceiro ou parceira, avó, avô ou babá. Também funciona com guarda compartilhada."
    ]
   },
   {
    "id": "jake-zaznamy-aloiz-vytvari",
    "q": "Que tipo de itens o Aloiz cria?",
    "a": [
     "Só dois tipos, para ficar simples:",
     "- **Evento** = o que acontece, quem deve estar onde e quando (natação, apresentação da escola, reunião). Sem horário, dura o dia inteiro, e pode durar vários dias.",
     "- **Tarefa** = o que precisa ser providenciado (assinar, pagar, levar, comprar, buscar). Tem um dia certo (“No dia”), um prazo (“Até um prazo”) ou nenhuma data.",
     "Exemplo: “segunda às 5 levar o Lucas na natação” = o evento Natação do Lucas + a tarefa Levar para você."
    ]
   },
   {
    "id": "co-dalsiho-umi",
    "q": "O que mais ele faz?",
    "a": [
     "- Encontra um pagamento em um convite e prepara um **QR code** para o app do banco (Tchéquia e Eslováquia).",
     "- Reconhece a **retirada de um pacote** e salva a transportadora, o número do pacote e o código.",
     "- Fica de olho em **duplicatas, mudanças, cancelamentos e conflitos** (duas coisas ao mesmo tempo).",
     "- **Criança doente**: registra a doença com um toque, prepara uma justificativa de falta para copiar e cancela as refeições em uma cantina conectada.",
     "- **Férias escolares e feriados** conforme o distrito da criança (Tchéquia e Eslováquia).",
     "- **Pergunte ao Aloiz**: “Quando é a próxima natação da Ana?”, “O que preciso pagar esta semana?” (também por voz ou pelo WhatsApp).",
     "- Funciona **mesmo sem sinal** (mostra o último estado e envia as mudanças depois).",
     "- Fala 15 idiomas."
    ]
   },
   {
    "id": "musim-si-neco-instalovat",
    "q": "Preciso instalar alguma coisa?",
    "a": [
     "Não. O Aloiz funciona no navegador em aloiz.vercel.app. No celular, adicione à tela de início (no Safari Compartilhar > Adicionar à Tela de Início, no Chrome menu > Adicionar à tela inicial) e ele passa a funcionar como um app. Para Android, logo estará também no Google Play."
    ]
   },
   {
    "id": "funguje-na-iphonu-i-androidu-a",
    "q": "Funciona no iPhone e no Android? E no computador?",
    "a": [
     "Sim, em qualquer aparelho com um navegador moderno. No iPhone, as notificações só funcionam se você abrir o Aloiz pelo ícone na tela de início."
    ]
   }
  ]
 },
 {
  "id": "pridavani-zaznamu",
  "title": "Adicionar itens",
  "items": [
   {
    "id": "pridani",
    "q": "Como adiciono um item?",
    "a": [
     "Toque em **Adicionar** e escolha:",
     "- **Tirar foto**: um bilhete, um mural, um caderno (até 3 fotos de uma vez),",
     "- **Enviar**: uma imagem, um print, um PDF ou um Word (.docx),",
     "- **Seu próprio texto**: cole uma mensagem copiada,",
     "- **Áudio**: toque no microfone e fale (“O Lucas tem dentista na quarta às dez”),",
     "- **Digitar manualmente**: preencha o formulário você mesmo, sem IA.",
     "Basta uma frase: “o aniversário da vovó é 14 de março”, “a Ema está com febre e fica em casa até sexta”, “minha identidade vale até maio”, “o Kuba queria um Lego”, “a Ema ganhou 20 reais” ou “já entreguei a inscrição”. Depois mostro no topo **em qual módulo** salvei, e você abre com um toque."
    ]
   },
   {
    "id": "co-je-pole-dalsi-kontext",
    "q": "O que é o campo “Mais contexto”?",
    "a": [
     "Uma observação opcional para o Aloiz, ex.: “Isto é só da Ana” ou “Já pagamos”. Ela tem prioridade sobre o que diz a mensagem."
    ]
   },
   {
    "id": "musim-kazdy-zaznam-schvalovat",
    "q": "Preciso aprovar cada item?",
    "a": [
     "Não. O que o Aloiz lê, ele salva na hora e marca com um **ponto de “não conferido”**. Você dá uma olhada para ver se está certo, e o ponto some quando você confirma ou edita o item. Tudo o que não foi conferido fica na tela **Para conferir**. A exceção são as mensagens dos sistemas escolares: essas o Aloiz mostra antes para você aprovar."
    ]
   },
   {
    "id": "jak-aloiz-pozna-pro-koho-to",
    "q": "Como o Aloiz sabe para quem é?",
    "a": [
     "Pelos nomes, apelidos, turma e escola que você preenche para os membros da família. Se não conseguir saber, ele coloca o item para você (“Eu”) e você pode mudar."
    ]
   },
   {
    "id": "muzu-sdilet-fotku-primo-z-galerie",
    "q": "Posso compartilhar uma foto direto da galeria ou do Messenger?",
    "a": [
     "Sim. Na galeria ou em outro app, toque em **Compartilhar > Aloiz**, acrescente um contexto se quiser e envie. O Aloiz lê em segundo plano e avisa quantos itens adicionou. (No Android, onde o Aloiz está na tela de início ou instalado pelo Google Play.)"
    ]
   },
   {
    "id": "muzu-poslat-zpravu-e-mailem-nebo",
    "q": "Posso mandar uma mensagem por e-mail ou pelo WhatsApp?",
    "a": [
     "Sim, veja a seção sobre conectar cantina, e-mail, WhatsApp e calendário."
    ]
   },
   {
    "id": "jak-dlouhou-zpravu-aloiz-precte",
    "q": "Que tamanho de mensagem o Aloiz consegue ler?",
    "a": [
     "No máximo 3 fotos de uma vez, um PDF de até 5 páginas e 3 MB, ou um texto de até 8.000 caracteres. Para coisas mais longas, mande só a parte com as datas."
    ]
   },
   {
    "id": "co-znamena-x-dni-predem-ve",
    "q": "O que significa “X dias antes” em uma mensagem?",
    "a": [
     "Se a escola escreve, por exemplo, “entreguem as fichas 3 dias antes”, o Aloiz dá à tarefa uma data 3 dias antes do evento."
    ]
   },
   {
    "id": "pozna-aloiz-opakovane-akce",
    "q": "O Aloiz reconhece eventos que se repetem?",
    "a": [
     "Sim: todo dia, toda semana, a cada 2 semanas, todo mês (por exemplo toda primeira terça ou última sexta) e todo ano. Você também pode definir a repetição à mão, incluindo “Repetir até”."
    ]
   }
  ]
 },
 {
  "id": "uprava-a-mazani",
  "title": "Editar, excluir, marcar como feito",
  "items": [
   {
    "id": "uprava",
    "q": "Como edito um item?",
    "a": [
     "Toque em qualquer lugar da linha do item. Abre a edição, onde você pode mudar o título, o tipo, para quem é, a data, o horário, o local, a repetição, o lembrete e a observação. Depois toque em **Salvar**."
    ]
   },
   {
    "id": "mazani",
    "q": "Como excluo um item?",
    "a": [
     "De dois jeitos:",
     "- **Deslize a linha para o lado** (esquerda ou direita) e confirme a exclusão.",
     "- Ou abra o item e toque em **Excluir item** lá embaixo.",
     "Logo depois de excluir, você pode tocar em **Desfazer**."
    ]
   },
   {
    "id": "smazal-jsem-omylem-jde-to-vratit",
    "q": "Excluí algo sem querer. Dá para recuperar?",
    "a": [
     "Sim. Os itens excluídos ficam na **Lixeira** por 30 dias (menu ≡ > Lixeira). Toque em **Restaurar**. Depois de 30 dias eles somem sozinhos."
    ]
   },
   {
    "id": "jak-smazu-jen-jeden-termin-opakovane",
    "q": "Como excluo só uma data de um evento que se repete?",
    "a": [
     "Quando você exclui um evento que se repete, o Aloiz pergunta se é para excluir só este dia ou todo o evento repetido."
    ]
   },
   {
    "id": "jak-oznacim-ukol-jako-hotovy",
    "q": "Como marco uma tarefa como feita?",
    "a": [
     "Toque no círculo ao lado da tarefa. Ela vai para **Feito** (com a opção Desfazer). A edição da tarefa também tem o botão **Feito**. Em uma tarefa que se repete, só aquela data é marcada como feita."
    ]
   },
   {
    "id": "kde-najdu-hotove-ukoly-a-jak",
    "q": "Onde encontro as tarefas feitas e como trago de volta?",
    "a": [
     "Na tela **Tarefas**, toque em **Feito** lá embaixo (ou na ficha do membro da família). Toque no círculo para trazer uma tarefa de volta. O botão **Limpar concluídos** as exclui."
    ]
   },
   {
    "id": "kde-vidim-z-ceho-zaznam-vznikl",
    "q": "Onde vejo de onde veio um item?",
    "a": [
     "Na edição do item, toque em **Origem** no canto superior direito. Você vê a foto, o e-mail ou o texto original e tudo o que veio dele. Se o Aloiz leu algo errado, toque em **Ler de novo**."
    ]
   },
   {
    "id": "proc-u-zdroje-vidim-zdroj-je",
    "q": "Por que a origem diz “Esta origem está criptografada”?",
    "a": [
     "As mensagens e fotos originais são criptografadas com uma chave que só existe no dispositivo onde você as enviou (veja a seção sobre dados e privacidade). Por isso você não consegue abri-las em outro celular ou navegador. Os itens em si (eventos e tarefas) aparecem em todos os lugares."
    ]
   },
   {
    "id": "jak-smazu-clena-rodiny",
    "q": "Como excluo um membro da família?",
    "a": [
     "Configurações > Família > toque no membro > excluir. Os itens dele também são excluídos. Se alguém está duas vezes na família, use **Juntar com…** e os itens passam para um deles."
    ]
   }
  ]
 },
 {
  "id": "seznamy-a-obrazovky",
  "title": "Listas e telas",
  "items": [
   {
    "id": "seznamy",
    "q": "Que listas e visões o Aloiz tem?",
    "a": [
     "- **Hoje**: o que tem hoje, o cartão **Prepare-se para amanhã**, as tarefas com prazo próximo (3 dias ou menos) e, abaixo, dia a dia, **Próximos dias**. Rolando para baixo, carregam mais semanas.",
     "- **Calendário**: visão do mês. Toque em um dia para ver o que tem e adicionar um item nele.",
     "- **Tarefas**: todas as tarefas pendentes: em um dia certo, com prazo (“Com prazo”) e **Sem data**. Escolha um membro da família lá em cima.",
     "- **Compras**: lista de compras, você a encontra na barra inferior ou puxando a barra para cima. Tarefas como “Comprar maiô” aparecem aqui sozinhas, e você pode adicionar outras coisas à mão.",
     "- **Prepare-se para amanhã / Para completar**: o que precisa ser arrumado ou preparado para amanhã. Marque o que já está pronto.",
     "- **Feito**: tarefas concluídas.",
     "- **Para conferir**: itens com ponto que você ainda não conferiu.",
     "- **Ficha do membro da família**: o que vem por aí para a pessoa nesta semana e nas próximas 3 semanas, e as tarefas dela. O resumo pode ser copiado e enviado para o outro pai ou mãe.",
     "- **Refeições**: quem tem refeição pedida em cada dia (se você conectar uma cantina).",
     "- **Arquivo**: todas as fotos, arquivos e e-mails que o Aloiz leu, por mês.",
     "- **Lixeira**: itens excluídos nos últimos 30 dias.",
     "- **Buscar**: a lupa lá embaixo: busca nos itens e nas mensagens enviadas."
    ]
   },
   {
    "id": "kronika",
    "q": "O que é o Diário?",
    "a": [
     "Um diário da família ou pessoal, dia a dia. Em cada dia você guarda uma foto e algumas palavras para rever depois. Ele fica na barra inferior ou puxando a barra para cima.",
     "Seu diário pessoal só você vê; o da família é visto pelas pessoas que você escolher. Você pode importar anotações do app Day One e baixar o Diário inteiro.",
     "A partir do plano Família você tem um diário pessoal e um da família, com uma foto por anotação. No plano Família+ você tem quantos diários quiser e até 5 fotos por anotação."
    ]
   },
   {
    "id": "vydaje",
    "q": "O que fazem Gastos, Notas fiscais e Assinaturas?",
    "a": [
     "Na tela Hoje, toque mais uma vez em **Hoje** embaixo e, na gaveta, abra **Gastos**. Em um só lugar você vê quanto entrou na família, quanto saiu e com o quê. Você envia o extrato do banco em CSV ou PDF; nada é conectado ao banco.",
     "- **Notas fiscais**: fotografe ou encaminhe uma nota e o Aloiz a lê (1 Lojzík), guarda e avisa você antes de a garantia acabar.",
     "- **Assinaturas**: quanto você paga, quando é o próximo pagamento e quando cancelar. As contas de energia também ficam aqui.",
     "**Notas fiscais** está em todos os planos pagos; **Gastos** e **Assinaturas**, a partir do plano Família."
    ]
   },
   {
    "id": "auto",
    "q": "O que o módulo Carro faz?",
    "a": [
     "Ele lembra da revisão, da inspeção, do óleo e dos pneus, fica de olho nas datas e calcula quanto o carro custa para você. Basta fotografar a nota da oficina ou o laudo da inspeção, ou anotar tudo à mão. Ele fica na barra inferior ou puxando a barra para cima. Está incluído a partir do plano Família.",
     "Em **Consumo** você anota um abastecimento ou uma recarga, ou envia o recibo do posto. Com dois tanques cheios e a quilometragem eu calculo o consumo e o custo do combustível por 1 km."
    ]
   },
   {
    "id": "rozvrh",
    "q": "Como coloco o horário escolar das crianças no Aloiz?",
    "a": [
     "Na tela Hoje, toque mais uma vez em **Hoje** embaixo e, na gaveta, abra **Horário escolar** e escolha a criança. Eu baixo o horário do Bakaláři, EduPage ou Škola OnLine conectado (sem gastar Lojzík, com substituições e aulas canceladas), leio de uma foto ou PDF (1 Lojzík) ou você digita à mão.",
     "Você vê quando cada um começa e termina e o que tem agora. Anote o que levar para cada matéria e eu lembro na noite anterior. Se o início ou o fim mudar para hoje ou amanhã, eu aviso (só no horário baixado da escola). Para a criança, você envia como imagem.",
     "Você também pode adicionar uma prova ou lição de casa pelo **+**: coloque uma captura de tela, foto ou mensagem e eu anoto no Horário escolar, na matéria certa (1 Lojzík).",
     "O **Horário escolar** está incluído a partir do plano Família."
    ]
   },
   {
    "id": "navyky",
    "q": "Como funcionam os Hábitos?",
    "a": [
     "Na tela Hoje, toque mais uma vez em **Hoje** embaixo e, na gaveta, abra **Hábitos**. Com **+** você adiciona um novo: **Cumprir** (fazer exercício, ler), **Quantidade** (8 copos de água) ou **Limitar** (doces no máximo duas vezes por semana). Escolha os dias ou quantas vezes por semana e, se quiser, o horário do lembrete. Na notificação é só tocar em Feito. Com **Evitar** você cuida do que não quer fazer por um tempo, por exemplo um mês sem comprar doces, e só anota o dia em que não der certo.",
     "Todo dia é só marcar. No hábito você vê o percentual, a maior sequência e o mês dia a dia, e no menu **≡** também o resumo do ano. Dias de doença não contam, e as férias você pula com **Não contar dias**. Você também pode escrever “hoje fiz exercício” em **+** ou no WhatsApp e eu anoto (1 Lojzík). Do mesmo jeito você cria um novo, por exemplo “hábito: fazer exercício três vezes por semana”.",
     "Você também pode acompanhar hábitos das crianças e dar na Mesada um prêmio por semana cumprida (a Mesada é a partir do plano Família). Em Hoje aparece só uma breve menção de que há hábitos no dia. Os **Hábitos** estão em todos os planos pagos, já no Padrão."
    ]
   },
   {
    "id": "kapesne",
    "q": "Como funcionam a Mesada e o Banco do Papai?",
    "a": [
     "Na tela Hoje, toque mais uma vez em **Hoje** embaixo e, na gaveta, abra **Mesada** e defina quanto cada criança recebe e quando. No dia do pagamento eu lembro você de manhã e é só tocar em Pagar. Você escolhe onde o dinheiro fica. **Na mão**: a criança leva. **Para o cofre**: você guarda e anota para que entregou. **No banco** (Banco do Papai): você guarda e ainda paga juros. Os juros quem define é você: são calculados todo dia sobre o saldo, creditados toda semana ou todo mês e depois também rendem. Em cada meta eu mostro quanto tempo falta.",
     "No banco dá para trancar dinheiro por um tempo com juros maiores (Depósito a prazo). **Mostrar para a criança** esconde os botões dos pais, para você poder entregar o celular. O dinheiro é só anotado, o de verdade fica com você. A **Mesada** está incluída a partir do plano Família.",
     "Você também pode adicionar **Recompensa por tarefas**. A criança faz a tarefa, você toca em Feito e a recompensa entra na próxima mesada, ou você paga na hora. Com o **Link para a criança** ela vê as economias, metas e tarefas no próprio celular, sem conta. Você pode cancelar o link quando quiser."
    ]
   },
   {
    "id": "zakaznicke-karty",
    "q": "Posso ter no Aloiz os cartões de fidelidade das lojas?",
    "a": [
     "Sim. Abra **Compras** e mude em cima para **Cartões de fidelidade**, fotografe o cartão ou envie uma captura de tela do app da loja e eu pego o código de barras ou QR. Você também pode digitar o número. No caixa, abra o cartão e deixe lerem o código; funciona até sem sinal.",
     "Você pode ter quantos cartões quiser, de graça. Só você os vê, a família não. Se uma loja muda o código no app com frequência, o cartão salvo não vai funcionar nela."
    ]
   },
   {
    "id": "hlidac-terminu",
    "q": "O que o Controle de validade faz?",
    "a": [
     "Na tela Hoje, toque mais uma vez em **Hoje** embaixo e, na gaveta, abra **Controle de validade** e anote até quando valem a identidade, o passaporte ou a carteira de motorista, ou quando é hora do check-up, do dentista ou da vacina. Funciona para crianças e adultos. Preparo uma tarefa para você com antecedência. Também posso ler a data de uma foto do documento (1 Lojzík); não guardo a foto nem o número do documento.",
     "Só guardo datas de saúde com o seu consentimento, que você pode retirar quando quiser. Uma babá ou avó com acesso somente leitura não vê este módulo. **Controle de validade** faz parte dos planos a partir do Família.",
     "Também acompanho os prazos da casa: seguro, manutenção do aquecedor, limpeza da chaminé e inspeções. Quando você marcar a tarefa, pergunto a próxima data."
    ]
   },
   {
    "id": "narozeniny",
    "q": "Como adiciono aniversários e datas especiais?",
    "a": [
     "Abra **Calendário**, toque no menu ≡ e escolha **Aniversários**. Toque em um nome para editar, ou toque no menu ≡ em Aniversários e datas especiais e escolha **Aniversários dos contatos** para carregá-los de um arquivo de contatos. Lembro você todo ano e, se você informar o ano, mostro também quantos anos são. Você pode organizar os dias em grupos e escolher se um grupo é visto pela família ou só por você. É grátis. Em cada pessoa você pode ativar **Lembrar do presente** e alguns dias antes eu crio uma tarefa; anote ideias de presente durante o ano. Adicione a data de nascimento dos filhos nas configurações da família. O jeito mais rápido de anotar uma ideia é o ícone **Presente** na tela de adicionar, mesmo sem saber o aniversário."
    ]
   },
   {
    "id": "jak-vidim-jen-veci-jednoho-ditete",
    "q": "Como vejo só as coisas de uma criança?",
    "a": [
     "Em Hoje, no Calendário e em Tarefas, escolha o membro da família no menu lá em cima."
    ]
   },
   {
    "id": "pro-koho-muze-byt-ukol",
    "q": "Para quem pode ser uma tarefa?",
    "a": [
     "Para um membro específico, para os **Pais** (todos os adultos veem), para as **Crianças** ou para a **Família toda**."
    ]
   },
   {
    "id": "jak-skryju-co-nechci-videt",
    "q": "Como oculto o que não quero ver?",
    "a": [
     "“Sem data”, “Com prazo”, o cartão “Prepare-se para amanhã” e cada mês têm um ícone de olho que oculta aquela parte."
    ]
   },
   {
    "id": "da-se-zobrazeni-zhustit-nebo-prepnout",
    "q": "Dá para deixar a visão mais compacta ou escura?",
    "a": [
     "Sim. Configurações > Layout: **Espaçoso / Compacto** e **Dia / Noite**."
    ]
   }
  ]
 },
 {
  "id": "skolni-systemy",
  "title": "Conectar sistemas escolares",
  "items": [
   {
    "id": "skoly",
    "q": "Quais sistemas escolares dá para conectar?",
    "a": [
     "**Bakaláři, EduPage, Škola OnLine** e, para creches, **Twigsee**. Estamos preparando outros (ex.: Edookit). Por enquanto são sistemas usados na Tchéquia e na Eslováquia."
    ]
   },
   {
    "id": "jak-skolni-system-pripojim",
    "q": "Como conecto um sistema escolar?",
    "a": [
     "Menu ≡ > Configurações > **Sistemas escolares** > Conectar. Escolha o sistema, encontre a escola (no Bakaláři pela cidade) e digite o mesmo usuário e senha do app da escola. No Twigsee são o seu e-mail e a senha."
    ]
   },
   {
    "id": "co-aloiz-ze-skoly-stahuje",
    "q": "O que o Aloiz baixa da escola?",
    "a": [
     "Mensagens da escola e eventos do calendário escolar (no Twigsee, os avisos do mural e os eventos da creche). Ele não baixa notas. As lições de casa do Bakaláři e do EduPage, e do EduPage também as provas, aparecem junto às aulas no módulo **Horário escolar**."
    ]
   },
   {
    "id": "jak-casto",
    "q": "Com que frequência?",
    "a": [
     "Sozinho, várias vezes por dia (mais ou menos a cada 4 horas). Você pode tocar em **Baixar agora** quando quiser."
    ]
   },
   {
    "id": "ulozi-se-to-samo",
    "q": "Isso é salvo automaticamente?",
    "a": [
     "Não. O que o Aloiz encontra na escola, ele mostra antes para você aprovar. Você salva, edita ou exclui cada item."
    ]
   },
   {
    "id": "je-moje-heslo-do-skoly-v",
    "q": "Minha senha da escola está segura?",
    "a": [
     "No Bakaláři, o Aloiz não guarda sua senha: só a usa para entrar e depois guarda apenas uma chave de acesso criptografada. Onde o sistema não permite um login duradouro, o Aloiz guarda a senha criptografada só no servidor. Ao desconectar, tudo é apagado. Os detalhes estão na Política de privacidade."
    ]
   },
   {
    "id": "co-kdyz-zmenim-heslo-do-skoly",
    "q": "E se eu mudar a senha da escola?",
    "a": [
     "O Aloiz avisa com uma notificação, e em Configurações > Sistemas escolares aparece **Entrar de novo**."
    ]
   },
   {
    "id": "stoji-stahovani-lojziky",
    "q": "Baixar custa Lojzíks?",
    "a": [
     "Cada download custa no máximo um Lojzík, e só se o Aloiz encontrar algo novo."
    ]
   },
   {
    "id": "jak-pripojeni-zrusim",
    "q": "Como cancelo a conexão?",
    "a": [
     "Configurações > Sistemas escolares > **Desconectar**."
    ]
   }
  ]
 },
 {
  "id": "pripojeni",
  "title": "Conectar cantina, e-mail, WhatsApp e calendário",
  "items": [
   {
    "id": "obedy",
    "q": "Com quais cantinas o Aloiz funciona?",
    "a": [
     "**Strava.cz, iCanteen e MobilKredit** (sistemas de cantinas escolares na Tchéquia e na Eslováquia)."
    ]
   },
   {
    "id": "co-v-obedech-muzu-delat",
    "q": "O que posso fazer em Refeições?",
    "a": [
     "Você vê quem tem refeição em cada dia, o cardápio e o saldo da conta. Pode **pedir, cancelar ou trocar** refeições. Depois do prazo da cantina, não dá mais."
    ]
   },
   {
    "id": "jak-jidelnu-pripojim",
    "q": "Como conecto uma cantina?",
    "a": [
     "Em Hoje, toque em **Refeições** > Conectar uma cantina. Escolha o sistema, digite o número ou o endereço da cantina, seu usuário e senha, e escolha de quem é a conta. Você pode ter mais de uma cantina."
    ]
   },
   {
    "id": "zrusi-aloiz-obedy-kdyz-je-dite",
    "q": "O Aloiz cancela as refeições quando meu filho fica doente?",
    "a": [
     "Sim. Ao registrar a doença, marque **Cancelar as refeições nestes dias**. Ele avisa se o prazo de algum dia já passou ou se uma refeição não pode ser reembolsada."
    ]
   },
   {
    "id": "email",
    "q": "Como mando um e-mail para o Aloiz?",
    "a": [
     "Encaminhe para **aloiz@aloiz.eu** do endereço que você usa no Aloiz. Seus outros endereços você adiciona em Configurações > Encaminhar e-mails. Cada um você confirma com um link que o Aloiz envia para ele. Em instantes, os itens aparecem no app. As coisas pessoais de um e-mail encaminhado ficam para quem era o destinatário original."
    ]
   },
   {
    "id": "whatsapp",
    "q": "Como conecto o WhatsApp?",
    "a": [
     "Configurações > **WhatsApp** > Conectar. O WhatsApp abre com uma mensagem pronta com um código; é só enviar (o código vale por uma hora). Depois você manda ao Aloiz fotos, documentos, textos e áudios, ou faz perguntas direto. Uma mensagem encaminhada e o texto que você escreve junto são lidos juntos. Você pode desconectar nas Configurações."
    ]
   },
   {
    "id": "telegram",
    "q": "Como conecto o Telegram?",
    "a": [
     "Configurações > **WhatsApp, Messenger e Telegram** > Conectar Telegram. O Telegram abre com o bot Aloiz, é só tocar em Iniciar (o link vale por uma hora). Depois você manda ou encaminha ao Aloiz fotos, documentos, texto e áudios, ou simplesmente faz perguntas. Uma mensagem encaminhada e o texto que você escrever junto são lidos juntos. Dá para desconectar em Configurações."
    ]
   },
   {
    "id": "kalendar",
    "q": "Como coloco os itens no meu próprio calendário (Google, iPhone, Outlook)?",
    "a": [
     "Configurações > **Calendário no celular**. Escolha o que quer: **Tudo, Só eventos ou Só tarefas** (as tarefas têm ☐ no título). Depois:",
     "- **iPhone e Mac**: toque em iPhone e Mac e confirme Assinar.",
     "- **Google Agenda**: a assinatura só pode ser adicionada no navegador (de preferência no computador). O Aloiz copia o endereço e você cola em “Do URL”. Depois a agenda aparece também no celular.",
     "Dica: adicione Eventos e Tarefas separadamente e dê a cada um uma cor diferente.",
     "Logo abaixo você escolhe o que mais enviar: por exemplo, desative garantias ou aniversários e ative hábitos ou doença. Vale também para um calendário que você já assina."
    ]
   },
   {
    "id": "proc-se-zmena-v-google-kalendari",
    "q": "Por que uma mudança não apareceu na hora no Google Agenda?",
    "a": [
     "O Google só atualiza as agendas assinadas a cada poucas horas. No Aloiz a mudança aparece na hora."
    ]
   },
   {
    "id": "muzu-zaznamy-upravovat-primo-v-google",
    "q": "Posso editar os itens direto no Google Agenda?",
    "a": [
     "Ainda não; o calendário é só para leitura. Faça as mudanças no Aloiz."
    ]
   },
   {
    "id": "muzu-si-stahnout-kalendar-jako-soubor",
    "q": "Posso baixar o calendário como arquivo?",
    "a": [
     "Sim: Configurações > Meus dados > Baixar calendário (.ics)."
    ]
   }
  ]
 },
 {
  "id": "rodina",
  "title": "Família e compartilhamento",
  "items": [
   {
    "id": "jak-pridam-cleny-rodiny",
    "q": "Como adiciono membros da família?",
    "a": [
     "Menu ≡ > **Família** > Adicionar. Escolha uma cor, Adulto ou Criança, um nome, apelidos (como a criança é chamada na escola) e, para crianças, turma e escola. Quanto mais você preencher, com mais precisão o Aloiz sabe o que é de quem."
    ]
   },
   {
    "id": "jak-pozvu-partnera",
    "q": "Como convido meu parceiro ou parceira?",
    "a": [
     "Configurações > Compartilhar família > **Convidar para a família** > Parceiro, parceira ou outro pai ou mãe. Mande o link ou o QR code. O link vale por 7 dias e pode ser usado só uma vez. A pessoa vê e edita tudo e pode convidar outros."
    ]
   },
   {
    "id": "muzu-pozvat-babicku-nebo-chuvu-aby",
    "q": "Posso convidar uma avó ou uma babá só para ver?",
    "a": [
     "Sim, escolha **Babá, avó ou avô**. Eles têm acesso **só de leitura** e veem apenas as crianças que você escolher."
    ]
   },
   {
    "id": "jak-funguje-stridava-pece",
    "q": "Como funciona a guarda compartilhada?",
    "a": [
     "Convide **o outro pai ou mãe de outra casa** e escolha os filhos em comum. Vocês dois vão ver e editar só os itens desses filhos; todo o resto continua separado para cada um. O compartilhamento pode ser encerrado a qualquer momento, e os dois ficam com uma cópia do que já foi registrado."
    ]
   },
   {
    "id": "musi-mit-kazdy-clen-rodiny-ucet",
    "q": "Cada membro da família precisa ter conta?",
    "a": [
     "Não. As crianças estão no Aloiz como membros da família sem conta. Só as pessoas que você convida precisam de conta."
    ]
   },
   {
    "id": "jak-poslu-akci-rodicum-kteri-aloize",
    "q": "Como mando um evento para pais que não têm o Aloiz?",
    "a": [
     "Abra o evento > **Compartilhar por link**. Quem tem o link vê o título, a data, o local, a observação e o que levar, mas não os nomes das crianças. A pessoa pode adicionar o evento ao próprio calendário. O link pode ser desativado."
    ]
   },
   {
    "id": "jak-z-rodiny-odejdu-nebo-nekoho",
    "q": "Como saio da família ou removo alguém?",
    "a": [
     "Configurações > Compartilhar família > Sair da família ou, no membro, **Remover da família**. O que a pessoa adicionou continua."
    ]
   }
  ]
 },
 {
  "id": "upozorneni-a-pripominky",
  "title": "Notificações e lembretes",
  "items": [
   {
    "id": "upozorneni",
    "q": "Que notificações o Aloiz vai me mandar?",
    "a": [
     "- **De manhã** (7:00): o que tem hoje.",
     "- **À noite** (19:00): o que espera você amanhã e o que arrumar.",
     "- **Na véspera de um evento** (18:00): o que ainda não está resolvido para ele.",
     "- **No domingo** (18:00): um resumo da semana toda.",
     "- **Lembretes** de cada item. Você pode adiá-los e marcar uma tarefa como feita na hora.",
     "- **Novos itens** de e-mail, WhatsApp e escola.",
     "Cada um pode ser ativado ou desativado em Configurações > Notificações."
    ]
   },
   {
    "id": "jak-upozorneni-zapnu",
    "q": "Como ativo as notificações?",
    "a": [
     "Configurações > Notificações > **Ativar notificações** e permita no navegador. Ative em cada dispositivo onde quiser recebê-las. Com **Enviar um teste** você confere se estão chegando."
    ]
   },
   {
    "id": "upozorneni-mi-nechodi-co-s-tim",
    "q": "As notificações não chegam. O que faço?",
    "a": [
     "Em Configurações > Notificações, toque em **Não apareceu nada?** O Aloiz mostra os passos para o seu celular ou computador. No iPhone, o Aloiz precisa ser aberto pelo ícone na tela de início."
    ]
   },
   {
    "id": "jak-nastavim-pripominku-u-konkretni-veci",
    "q": "Como coloco um lembrete em uma coisa específica?",
    "a": [
     "Na edição do item, escolha **Lembrete**: na hora do início, X minutos/horas antes, na noite anterior, uma semana antes, só no resumo da manhã ou personalizado.",
     "O lembrete individual de um item é enviado somente à conta que o configurou; os resumos da manhã e da noite continuam seguindo as configurações de cada pessoa da família."
    ]
   }
  ]
 },
 {
  "id": "dotazy-a-hledani",
  "title": "Perguntas ao Aloiz e busca",
  "items": [
   {
    "id": "na-co-se-muzu-aloize-zeptat",
    "q": "O que posso perguntar ao Aloiz?",
    "a": [
     "Qualquer coisa sobre seu calendário e suas tarefas: “Quando é a próxima natação da Ana?”, “O que preciso pagar esta semana?”. Você pode escrever, falar ou usar o WhatsApp. Cada resposta custa um Lojzík."
    ]
   },
   {
    "id": "jak-najdu-stary-zaznam-nebo-zpravu",
    "q": "Como encontro um item ou uma mensagem antiga?",
    "a": [
     "Toque na lupa lá embaixo. Ela busca nos itens futuros e passados e também nas mensagens e fotos enviadas."
    ]
   }
  ]
 },
 {
  "id": "soukromi-a-data",
  "title": "Dados e privacidade",
  "items": [
   {
    "id": "data",
    "q": "Quem vê meus dados?",
    "a": [
     "Só você e as pessoas que você convidar para a família (avós e babás, só as crianças que você escolher para elas)."
    ]
   },
   {
    "id": "kde-jsou-data-ulozena",
    "q": "Onde os dados ficam guardados?",
    "a": [
     "Em servidores na UE (Frankfurt, serviço Supabase)."
    ]
   },
   {
    "id": "cte-moje-zpravy-umela-inteligence-uci",
    "q": "A inteligência artificial lê minhas mensagens? Ela aprende com elas?",
    "a": [
     "Uma foto, um PDF, um texto ou um e-mail é lido pela IA (Claude, da Anthropic) só no momento da leitura, para separar datas e tarefas. A Anthropic não usa seu conteúdo para treinar os modelos dela."
    ]
   },
   {
    "id": "jsou-moje-fotky-a-e-maily",
    "q": "Minhas fotos e e-mails são criptografados?",
    "a": [
     "Sim. O texto original dos e-mails e mensagens, suas observações, fotos e PDFs são guardados só criptografados com uma chave criada no seu dispositivo, que nunca sai dele. Ninguém mais consegue abri-los, nem nós. Os eventos e tarefas não são criptografados, para poderem ser compartilhados com a família e enviados nas notificações e no calendário.",
     "Exceção: os documentos dos módulos Notas fiscais, Assinaturas e Carro não são criptografados com a chave do aparelho e ficam guardados até você excluí-los, para que sua família também possa abri-los.",
     "Atenção: se você limpar os dados do navegador ou trocar de celular, não vai conseguir abrir as origens antigas. Os itens que vieram delas continuam."
    ]
   },
   {
    "id": "jak-dlouho-fotky-a-e-maily",
    "q": "Por quanto tempo vocês guardam fotos e e-mails?",
    "a": [
     "Só pelo tempo necessário. Uma origem se apaga sozinha no dia seguinte ao fim do último evento que veio dela, e no caso de tarefas depois que forem feitas. Uma origem da qual não sobrou nada é apagada depois de 30 dias. Além disso, os e-mails encaminhados ficam guardados por 45 dias no serviço Postmark (que recebe os e-mails), como proteção contra spam."
    ]
   },
   {
    "id": "muzu-si-stahnout-svoje-data",
    "q": "Posso baixar meus dados?",
    "a": [
     "Sim: Configurações > **Meus dados** > Baixar tudo (JSON) ou o calendário (.ics)."
    ]
   },
   {
    "id": "jak-zrusim-ucet",
    "q": "Como excluo minha conta?",
    "a": [
     "Configurações > Conta > **Excluir conta**. Tudo é apagado (família, itens, fotos, e-mails, configurações) e não dá para desfazer.",
     "**Atenção:** excluir a conta não cancela uma assinatura do Google Play. Se você tem um plano pago, cancele antes no Google Play > Pagamentos e assinaturas, senão a cobrança continua."
    ]
   },
   {
    "id": "kde-najdu-cele-zasady",
    "q": "Onde encontro as políticas completas?",
    "a": [
     "Nas páginas **Privacidade** (aloiz.eu/soukromi) e **Termos de uso** (aloiz.eu/podminky)."
    ]
   }
  ]
 },
 {
  "id": "cena",
  "title": "O que é grátis e o que é pago",
  "items": [
   {
    "id": "zdarma",
    "q": "O Aloiz é grátis?",
    "a": [
     "Sim. São grátis: calendário, tarefas, listas, família e compartilhamento, notificações, conexão com escolas, cantinas, e-mail, WhatsApp e calendário, cadastro manual. Só o uso da inteligência artificial (Lojzíks) é limitado.",
     "Os planos pagos incluem os módulos **Notas fiscais e Hábitos** (todos os planos) e **Gastos, Assinaturas, Carro, Diário, Mesada, Horário escolar e Controle de validade** (a partir do plano Família).",
     "Também são grátis os **Cartões de fidelidade** e os **aniversários e datas especiais**."
    ]
   },
   {
    "id": "testovaci-obdobi",
    "q": "Por que agora tenho todos os módulos de graça?",
    "a": [
     "Estamos testando o Aloiz, por isso **até 05/01/2027** todo mundo tem todos os módulos de graça, inclusive os pagos. Depois valem os planos. O que você salvar continua disponível para leitura mesmo sem pagar. O número de Lojzíks não muda."
    ]
   },
   {
    "id": "lojzici",
    "q": "O que são os Lojzíks?",
    "a": [
     "Um Lojzík é um uso da IA: ler uma foto, um documento, um texto, um áudio ou um e-mail, ou responder a uma pergunta. Você ganha **4 Lojzíks por mês** de graça. Os Lojzíks mensais não usados expiram no fim do mês. Quantos restam e no que a IA trabalhou você vê em Configurações > Planos e Lojzíks."
    ]
   },
   {
    "id": "co-se-nepocita-jako-lojzik",
    "q": "O que não conta como Lojzík?",
    "a": [
     "Cadastro e edição manuais, um download da escola em que o Aloiz não encontrou nada, e reconhecer se algo é uma pergunta ou um item novo."
    ]
   },
   {
    "id": "co-se-stane-kdyz-mi-lojzici",
    "q": "O que acontece quando meus Lojzíks acabam?",
    "a": [
     "O Aloiz continua funcionando sem IA: todo o resto funciona, você só adiciona os novos itens à mão. Os e-mails encaminhados ficam salvos no Arquivo sem serem lidos, e as mensagens da escola esperam. Novos Lojzíks chegam no começo do mês seguinte. Você também pode comprar mais ou mudar para um plano maior em **Configurações > Planos e Lojzíks** (no app Aloiz do Google Play)."
    ]
   },
   {
    "id": "tarify",
    "q": "Quais são os planos pagos?",
    "a": [
     "Você compra os planos no app Aloiz do Google Play em **Configurações > Planos e Lojzíks**. Depois o plano vale em todo lugar onde você entrar com a mesma conta, inclusive na web e no iPhone.",
     "- **Grátis**: 0 CZK, 4 Lojzíks por mês",
     "- **Padrão**: 49 CZK por mês ou 490 CZK por ano, 25 Lojzíks por mês (só para você)",
     "- **Família**: 89 CZK por mês ou 890 CZK por ano, 50 Lojzíks por mês (para a família toda)",
     "- **Família+**: 199 CZK por mês ou 1.990 CZK por ano, 500 Lojzíks por mês (para a família toda, com proteção de uso justo de no máximo 20 Lojzíks por dia)",
     "**Oferta de lançamento:** quem assinar até **30/06/2027** paga um quarto do preço no primeiro mês: Padrão 12 CZK, Família 22 CZK, Família+ 50 CZK. Vale para a assinatura mensal, uma vez por novo assinante. A partir do segundo mês você paga o preço normal.",
     "Os preços incluem impostos. Pagamento anual = 2 meses grátis. Os Lojzíks do plano se renovam todo mês, e os não usados expiram no fim do mês. No plano Família+, uma proteção de uso justo garante que ninguém abuse da IA: a família pode usar no máximo 20 Lojzíks em um dia, no dia seguinte são 20 de novo, até acabarem os 500 Lojzíks do mês. No uso normal de uma família, você não vai chegar nesse limite.",
     "**Bônus em todo plano pago: Notas fiscais e controle de garantias.** Fotografe ou encaminhe uma nota fiscal e o Aloiz a salva, soma seus gastos e lembra você um mês antes de a garantia acabar. Ler uma nota fiscal custa um Lojzík. No plano Família e no Família+, a família toda tem as Notas fiscais. Quando o plano acaba, você continua vendo as notas salvas, só que o Aloiz não lê mais as novas.",
     "**Hábitos em todo plano pago.** Fazer exercício, ler ou beber mais água: o Aloiz lembra, você marca e vê como está indo. Marcar não custa nenhum Lojzík.",
     "**A partir do Família, os Gastos completos.** Você vê em um só lugar quanto entrou, quanto saiu e com quê. As assinaturas (Netflix) e as contas recorrentes (energia, telefone) têm cada uma o seu total. Os gastos vêm das notas fiscais e das tarefas pagas; o resto você adiciona à mão ou envia um extrato do banco em CSV ou PDF. Você pode adicionar suas próprias categorias às que já existem. Um extrato pode ter até 500 movimentações e 60 páginas com Família, e até 1.500 movimentações e 100 páginas com Família+."
    ]
   },
   {
    "id": "sdili-se-lojzici-s-rodinou",
    "q": "Os Lojzíks são compartilhados com a família?",
    "a": [
     "No plano Padrão, os Lojzíks são só da conta que paga. No plano Família e no Família+, todos os adultos com acesso total na família dividem um saldo comum. Avós e babás (só leitura) não usam a IA. A outra casa na guarda compartilhada tem o próprio plano."
    ]
   },
   {
    "id": "muzu-si-lojziky-dokoupit-bez-predplatneho",
    "q": "Posso comprar Lojzíks sem assinatura?",
    "a": [
     "Sim, **10 Lojzíks por 39 CZK** como compra única no app Aloiz do Google Play. Os Lojzíks comprados **não expiram**. O Aloiz usa primeiro os Lojzíks mensais e só depois os comprados."
    ]
   },
   {
    "id": "jak-se-plati-a-jak-predplatne",
    "q": "Como pago e como cancelo uma assinatura?",
    "a": [
     "Pelo Google Play. A assinatura **renova automaticamente** (a mensal todo mês, a anual todo ano) até você cancelar. Você pode cancelar quando quiser no Google Play > Pagamentos e assinaturas. O plano continua ativo até o fim do período pago, depois você passa para o Grátis e mantém seus dados. Você pode trocar de plano em **Configurações > Planos e Lojzíks**; o restante do período já pago é levado em conta."
    ]
   },
   {
    "id": "vraceni-penez",
    "q": "Posso receber meu dinheiro de volta?",
    "a": [
     "O reembolso de compras no Google Play é feito pelo Google, segundo as regras dele. Até 48 horas depois da compra, você pode pedir direto no Google Play (play.google.com > Histórico de pedidos). Depois disso, escreva para nós (menu ≡ > envelope Fale comigo) e analisamos cada pedido."
    ]
   },
   {
    "id": "kdyz-platce-odejde",
    "q": "E se quem paga o plano sair da família ou excluir a conta?",
    "a": [
     "Todos os outros da família voltam para o Grátis (4 Lojzíks por mês) e mantêm seus dados. Mas a assinatura do Google Play continua até quem paga cancelar no Google Play > Pagamentos e assinaturas."
    ]
   },
   {
    "id": "prijdu-o-data-kdyz-prestanu-platit",
    "q": "Perco meus dados se parar de pagar?",
    "a": [
     "Não. Seus dados ficam; você só volta para 4 Lojzíks por mês. Os Lojzíks comprados continuam com você."
    ]
   }
  ]
 },
 {
  "id": "bez-registrace",
  "title": "Teste sem cadastro",
  "items": [
   {
    "id": "zkouska",
    "q": "Posso experimentar o Aloiz sem cadastro?",
    "a": [
     "Sim. É só abrir aloiz.vercel.app e você já está no app. Pode olhar tudo, e **o Aloiz lê uma foto ou mensagem para você de graça**."
    ]
   },
   {
    "id": "co-na-zkousku-jde-a-co",
    "q": "O que funciona no teste e o que não funciona?",
    "a": [
     "No teste você pode mandar uma mensagem menor: 1 foto, um PDF de até 1,5 MB ou um texto de até 4.000 caracteres. Notificações, família, escola, refeições, WhatsApp e outras funções só funcionam depois do cadastro."
    ]
   },
   {
    "id": "co-se-stane-s-tim-co",
    "q": "O que acontece com o que eu testei?",
    "a": [
     "Depois do cadastro, tudo fica. Sem cadastro, o que você testou se apaga sozinho em até 24 horas desde o início do teste, inclusive as imagens e os documentos enviados. Você pode encerrar e apagar o teste na hora nas Configurações."
    ]
   },
   {
    "id": "jak-se-zaregistruju",
    "q": "Como me cadastro?",
    "a": [
     "Toque em **Cadastrar** (ou Cadastre-se grátis) e continue com o Google ou com e-mail. O cadastro é grátis e você ganha 4 Lojzíks por mês."
    ]
   },
   {
    "id": "uz-mam-ucet-prenese-se-do",
    "q": "Já tenho conta. O teste vai para ela?",
    "a": [
     "Não. Se você entrar em uma conta existente durante o teste, o que você testou não é transferido para ela."
    ]
   }
  ]
 },
 {
  "id": "ucet",
  "title": "Conta e login",
  "items": [
   {
    "id": "jak-se-prihlasim",
    "q": "Como entro?",
    "a": [
     "Com o Google ou por e-mail: digite seu endereço e toque no link que você receber. Não há senha para lembrar."
    ]
   },
   {
    "id": "odkaz-mi-neprisel",
    "q": "O link não chegou.",
    "a": [
     "Confira a pasta de spam ou de promoções. Você pode pedir um novo link depois de um minuto."
    ]
   },
   {
    "id": "jak-zmenim-jazyk",
    "q": "Como mudo o idioma?",
    "a": [
     "Lá embaixo no menu ≡ (o globo) ou em Configurações > Idioma. Os novos itens lidos e as notificações também ficam no idioma escolhido."
    ]
   },
   {
    "id": "jak-nahlasim-chybu-nebo-poslu-napad",
    "q": "Como relato um erro ou mando uma ideia?",
    "a": [
     "Lá embaixo no menu ≡, toque no envelope **Fale comigo**, ou escreva para support@aloiz.eu. Lemos todas as mensagens."
    ]
   }
  ]
 }
];
export default FAQ;
