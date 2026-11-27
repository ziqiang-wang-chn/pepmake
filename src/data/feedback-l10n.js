// Portuguese / French / German copy for the customer-feedback entries.
// The English and Spanish text lives in feedback.js; this overlay only adds the
// three locales that were previously falling back to English on /pt /fr /de.
// Translation rules: keep the customer's own words short, never add efficacy or
// dosing claims, and do not invent facts that are not visible in the screenshot.

const PT = {
    'fb-br-20261126': {
        heading: 'Estudo de caso de cliente no Brasil: oito amostras, todas acima de 99% de pureza',
        body: [
            'Um cliente no Brasil enviou amostras de uma mesma remessa para um laboratório independente, o NexGen Lab. Oito itens do catálogo foram analisados e todos ficaram acima de 99% de pureza.',
            'Cada linha é uma amostra: produto e volume, código do lote, laboratório, tipo de análise, peptídeo-alvo e resultado. São reportados dois números: a pureza em porcentagem e a massa líquida de peptídeo em miligramas. A pureza é a fração da amostra que corresponde à sequência-alvo; a massa líquida é quanto foi efetivamente medido no frasco. Vários frascos têm mais do que o rótulo indica (BPC-157 10 mg mediu 11,95 mg; Ipamorelin 10 mg mediu 12,89 mg); isso é sobre-enchimento normal, não promessa de mais potência.',
            'Os códigos de lote tornam os resultados verificáveis: BC1126 (BPC-157), GHK1001126 (GHK-Cu), IP101126 (Ipamorelin), MS401126 (MOTS-c), GLP2601126 (GLP TZ), GLP3401126 (GLP RT), SS101126 (SS-31) e TSM101126 (Tesamorelin). O comprador pode citar qualquer um deles e receber o mesmo documento.',
            'A reação do cliente está na última captura: “Being honest I’m very happy with the results. Can wait to place the next order”. Na mesma conversa ele diz que vai reanalisar o pacote que chegava naquela semana e menciona uma remessa de 100 kg de peptídeos. O ponto útil é esse: o comprador não confia na nossa palavra, testa cada entrega, e o volume acompanha o resultado. O menor valor do conjunto é 99,17% — publicamos a faixa, não o melhor frasco.',
        ],
        alt: 'Cinco tabelas de resultados do NexGen Lab e a resposta do comprador brasileiro no WhatsApp',
        captions: [
            'BPC-157 10 mg, lote BC1126: 99,89% de pureza, 11,95 mg de massa líquida',
            'GHK-Cu 100 mg, Ipamorelin 10 mg e MOTS-c 40 mg: 99,40–99,96% de pureza',
            'Linha do GHK-Cu ampliada: 99,40% de pureza, 97,00 mg de massa líquida',
            'GLP TZ, lote GLP2601126: 99,95% de pureza, 65,80 mg de massa líquida',
            'GLP RT, SS-31 e Tesamorelin: 99,17–99,95% de pureza',
            'Tabelas de resultados enviadas no chat antes da resposta do cliente',
            '“Muito feliz com os resultados”: próximo pedido e 100 kg a caminho',
        ],
    },
    'fb-001': {
        heading: 'Análise de amostras de peptídeos: pureza e massa líquida',
        quote: 'pureza e massa líquida excelentes, excelentes, excelentes',
        body: [
            'Após receber seis resultados de análise, o comprador destacou duas medições: pureza e massa líquida. A mensagem no WhatsApp registra uma avaliação positiva de ambas.',
            'O comprador foi enfático ao elogiar a pureza e a massa líquida e disse que pretendia fazer um pedido maior em algumas semanas. O elogio fica vinculado a duas medições concretas.',
        ],
        alt: 'Mensagem de WhatsApp anonimizada elogiando pureza e massa líquida após seis resultados',
    },
    'fb-003': {
        heading: 'Entrega de peptídeos de pesquisa: pacote recebido em bom estado',
        quote: 'Recebi o pacote em ótimo estado, muito obrigado!',
        body: [
            'Após receber o pacote, o comprador escreveu que chegou em ótimo estado e disse que já esperava ansiosamente o próximo pedido.',
            'A captura começa com uma atualização da transportadora. Em seguida, o comprador confirma o recebimento com suas próprias palavras, destaca o estado do pacote e já menciona um novo pedido.',
        ],
        alt: 'Captura anonimizada de WhatsApp confirmando que o pacote chegou em ótimo estado',
    },
    'fb-004': {
        heading: 'Embalagem de frascos de peptídeos em foto no WhatsApp',
        quote: 'Perfeito',
        body: [
            'A conversa inclui uma foto de frascos de pesquisa em caixas com rótulos visíveis. O cliente respondeu “Perfeito” depois de ver a foto.',
            'A imagem mostra várias caixas juntas, com estojos transparentes que deixam ver os lacres e rótulos externos. A resposta curta vem logo após a foto, o que deixa claro o que a motivou.',
        ],
        alt: 'Captura anonimizada de WhatsApp com frascos de pesquisa embalados e a resposta do cliente',
    },
    'fb-007': {
        heading: 'Avaliação de cliente sobre Retatrutida e uma pergunta sobre a origem',
        quote: 'As pessoas aqui gostam muito da sua Retatrutida.',
        body: [
            'Em uma conversa de WhatsApp em português, o comprador deu uma opinião favorável sobre a Retatrutida e perguntou qual laboratório a forneceu.',
            'O comprador disse que o grupo dele gostava da Retatrutida e a comparou favoravelmente com outras que havia vendido. Ao ser questionado para esclarecer, confirmou que se referia a este produto.',
        ],
        alt: 'Captura anonimizada de WhatsApp: comentário de cliente mencionando Retatrutida',
    },
    'fb-006': {
        heading: 'Retorno de um comprador sobre dois produtos do catálogo',
        body: [
            'O comprador voltou ao WhatsApp com impressões pessoais sobre dois produtos do catálogo. A conversa seguiu com uma pergunta sobre se ele tinha obtido resultados de análise.',
            'Ele aprovou os dois produtos e pediu à equipe que continuasse assim. Questionado sobre resultados de análise, respondeu que não e explicou que os comentários vinham da experiência pessoal.',
        ],
        alt: 'Captura de WhatsApp: conversa com um comprador sobre os produtos',
    },
    'fb-008': {
        heading: 'Comentários repassados em uma conversa com o comprador',
        body: [
            'Neste intercâmbio de WhatsApp, o comprador repassou comentários favoráveis recebidos de outras pessoas e disse que o grupo dele estava crescendo.',
            'Ele acrescentou que o retorno positivo também falava bem da equipe. A equipe respondeu que ficou contente com o reconhecimento.',
        ],
        alt: 'Captura de WhatsApp: cliente compartilha comentários positivos',
    },
    'fb-009': {
        heading: 'Avaliação de cliente sobre a comunicação e o suporte contínuo',
        body: [
            'A conversa inclui uma mensagem encaminhada por um comprador. Nela, a pessoa agradece à equipe pela orientação e pelo suporte contínuo.',
            'A nota encaminhada menciona orientação e suporte contínuo junto com a avaliação positiva dos produtos. O comprador explicou que a mensagem vinha de alguém do grupo dele.',
        ],
        alt: 'Captura de WhatsApp: cliente menciona o suporte recebido',
    },
    'fb-010': {
        heading: 'Retorno de um cliente em uma conversa de WhatsApp',
        body: [
            'A captura mostra um cliente retomando a conversa para compartilhar impressões pessoais após um intercâmbio anterior.',
            'Depois do contato anterior, o cliente voltou com uma atualização e respondeu “Sim, muito bom”. A equipe respondeu e reafirmou a confiança na qualidade do produto.',
        ],
        alt: 'Captura de WhatsApp: conversa com um cliente',
    },
};

const FR = {
    'fb-br-20261126': {
        heading: 'Étude de cas client au Brésil : huit échantillons, tous au-dessus de 99 % de pureté',
        body: [
            'Un client brésilien a envoyé les échantillons d’une même livraison à un laboratoire indépendant, NexGen Lab. Huit références du catalogue ont été analysées et toutes dépassent 99 % de pureté.',
            'Chaque ligne correspond à un échantillon : produit et format, code de lot, laboratoire, type d’analyse, peptide cible et résultat. Deux chiffres sont publiés : la pureté en pourcentage et la masse nette de peptide en milligrammes. La pureté est la part de l’échantillon qui correspond à la séquence cible ; la masse nette est la quantité réellement mesurée dans le flacon. Plusieurs flacons contiennent davantage que l’étiquette (BPC-157 10 mg mesuré 11,95 mg ; Ipamorelin 10 mg mesuré 12,89 mg) : c’est un sur-remplissage habituel, pas la promesse d’une puissance supérieure.',
            'Les codes de lot rendent ces résultats vérifiables : BC1126 (BPC-157), GHK1001126 (GHK-Cu), IP101126 (Ipamorelin), MS401126 (MOTS-c), GLP2601126 (GLP TZ), GLP3401126 (GLP RT), SS101126 (SS-31) et TSM101126 (Tesamorelin). L’acheteur peut citer n’importe lequel et recevoir le même document.',
            'La réaction du client figure sur la dernière capture : « Being honest I’m very happy with the results. Can wait to place the next order ». Dans la même conversation, il précise qu’il refera analyser le colis attendu cette semaine-là et mentionne une livraison de 100 kg de peptides. C’est l’intérêt de ce dossier : l’acheteur ne nous croit pas sur parole, il teste chaque livraison, et le volume suit le résultat. La valeur la plus basse du lot est 99,17 % — nous publions la fourchette, pas le meilleur flacon.',
        ],
        alt: 'Cinq tableaux de résultats NexGen Lab et la réponse WhatsApp de l’acheteur brésilien',
        captions: [
            'BPC-157 10 mg, lot BC1126 : 99,89 % de pureté, 11,95 mg de masse nette',
            'GHK-Cu 100 mg, Ipamorelin 10 mg et MOTS-c 40 mg : 99,40–99,96 % de pureté',
            'Ligne GHK-Cu agrandie : 99,40 % de pureté, 97,00 mg de masse nette',
            'GLP TZ, lot GLP2601126 : 99,95 % de pureté, 65,80 mg de masse nette',
            'GLP RT, SS-31 et Tesamorelin : 99,17–99,95 % de pureté',
            'Tableaux de résultats envoyés dans la conversation avant la réponse du client',
            '« Très content des résultats » : prochaine commande et 100 kg en route',
        ],
    },
    'fb-001': {
        heading: 'Analyse d’échantillons de peptides : pureté et masse nette',
        quote: 'excellente, excellente, excellente pureté et masse nette',
        body: [
            'Après avoir reçu six résultats, l’acheteur a mis en avant deux mesures : la pureté et la masse nette. Son message WhatsApp consigne une appréciation positive des deux.',
            'L’acheteur a insisté sur l’excellente pureté et la masse nette, et indiqué qu’il comptait passer une commande plus importante dans quelques semaines. L’éloge porte donc sur deux mesures précises.',
        ],
        alt: 'Message WhatsApp anonymisé saluant la pureté et la masse nette après six résultats',
    },
    'fb-003': {
        heading: 'Livraison de peptides de recherche : colis reçu en bon état',
        quote: 'Colis reçu en très bon état, merci beaucoup !',
        body: [
            'Après réception du colis, l’acheteur a écrit qu’il était arrivé en très bon état et a dit attendre sa prochaine commande.',
            'La capture commence par une mise à jour du transporteur. L’acheteur confirme ensuite la réception dans ses propres mots, précise l’état du colis et évoque une nouvelle commande.',
        ],
        alt: 'Capture WhatsApp anonymisée confirmant que le colis est arrivé en très bon état',
    },
    'fb-004': {
        heading: 'Conditionnement des flacons de peptides sur une photo WhatsApp',
        quote: 'Parfait',
        body: [
            'L’échange comprend une photo de flacons de recherche en boîtes avec étiquettes visibles. Le client a répondu « Parfait » après l’envoi de la photo.',
            'La photo montre plusieurs boîtes ensemble, dont des étuis transparents laissant voir les bouchons et des étiquettes à l’extérieur. La réponse brève suit immédiatement l’image, ce qui en explique le déclencheur.',
        ],
        alt: 'Capture WhatsApp anonymisée montrant des flacons conditionnés et la réponse du client',
    },
    'fb-007': {
        heading: 'Avis client sur le Retatrutide et question sur l’origine',
        quote: 'Les gens ici apprécient vraiment votre Retatrutide.',
        body: [
            'Dans un échange WhatsApp en portugais, l’acheteur a donné un avis favorable sur le Retatrutide et demandé quel laboratoire le fournissait.',
            'L’acheteur a indiqué que son groupe appréciait le Retatrutide et l’a comparé favorablement à d’autres produits qu’il avait vendus. Interrogé pour préciser, il a confirmé qu’il parlait bien de ce produit.',
        ],
        alt: 'Capture WhatsApp anonymisée : commentaire d’un client mentionnant le Retatrutide',
    },
    'fb-006': {
        heading: 'Retour d’un acheteur sur deux produits du catalogue',
        body: [
            'L’acheteur a repris contact sur WhatsApp avec ses impressions personnelles sur deux produits du catalogue. L’échange s’est poursuivi par une question sur d’éventuels résultats d’analyse.',
            'Il a approuvé les deux produits et encouragé l’équipe à continuer ainsi. Interrogé sur d’éventuels résultats d’analyse, il a répondu que non et précisé que ses commentaires relevaient de son expérience personnelle.',
        ],
        alt: 'Capture WhatsApp : conversation avec un acheteur sur les produits',
    },
    'fb-008': {
        heading: 'Des retours transmis dans une conversation avec un acheteur',
        body: [
            'Dans cet échange WhatsApp, l’acheteur a transmis des commentaires favorables reçus d’autres personnes et indiqué que son groupe grandissait.',
            'Il a ajouté que ces retours positifs rejaillissaient aussi sur l’équipe. L’équipe a répondu être heureuse de ce retour.',
        ],
        alt: 'Capture WhatsApp : un client partage un retour positif',
    },
    'fb-009': {
        heading: 'Avis client sur la communication et le suivi',
        body: [
            'L’échange comprend un message transmis par un acheteur. L’auteur y remercie l’équipe pour ses conseils et son suivi.',
            'Le message transmis cite les conseils et le suivi aux côtés d’un avis positif sur les produits. L’acheteur a précisé qu’il provenait d’une personne de son groupe.',
        ],
        alt: 'Capture WhatsApp : un client évoque le suivi reçu',
    },
    'fb-010': {
        heading: 'Retour d’un client dans une conversation WhatsApp',
        body: [
            'La capture montre un client revenant dans la conversation pour partager ses impressions après un premier échange.',
            'Après l’échange initial, le client est revenu avec une mise à jour et a répondu « Oui, très bien ». L’équipe a répondu et réaffirmé sa confiance dans la qualité du produit.',
        ],
        alt: 'Capture WhatsApp : conversation avec un client',
    },
};

const DE = {
    'fb-br-20261126': {
        heading: 'Fallstudie aus Brasilien: acht Proben, alle über 99 % Reinheit',
        body: [
            'Ein Kunde aus Brasilien schickte Proben aus einer Lieferung an ein unabhängiges Labor, NexGen Lab. Acht Katalogpositionen wurden geprüft, alle lagen über 99 % Reinheit.',
            'Jede Zeile ist eine Probe: Produkt und Füllmenge, Chargencode, Labor, Testart, Zielpeptid und Ergebnis. Angegeben werden zwei Werte: die Reinheit in Prozent und die Nettomasse des Peptids in Milligramm. Die Reinheit ist der Anteil der Probe, der der Zielsequenz entspricht; die Nettomasse ist die tatsächlich in der Vial gemessene Menge. Mehrere Vials enthalten mehr als auf dem Etikett steht (BPC-157 10 mg gemessen 11,95 mg; Ipamorelin 10 mg gemessen 12,89 mg) – das ist übliche Überfüllung, kein Versprechen höherer Wirkung.',
            'Erst die Chargencodes machen die Ergebnisse prüfbar: BC1126 (BPC-157), GHK1001126 (GHK-Cu), IP101126 (Ipamorelin), MS401126 (MOTS-c), GLP2601126 (GLP TZ), GLP3401126 (GLP RT), SS101126 (SS-31) und TSM101126 (Tesamorelin). Ein Käufer kann jeden davon nennen und erhält dasselbe Dokument.',
            'Die Reaktion des Kunden steht auf dem letzten Screenshot: „Being honest I’m very happy with the results. Can wait to place the next order“. Im selben Verlauf kündigt er an, das in dieser Woche eintreffende Paket erneut testen zu lassen, und nennt eine eingehende 100-kg-Peptidlieferung. Das ist der brauchbare Teil: Der Käufer glaubt uns nicht aufs Wort, er testet jede Lieferung, und das Volumen folgt dem Testergebnis. Der niedrigste Wert im Satz ist 99,17 % – wir zeigen die Spanne, nicht die beste Vial.',
        ],
        alt: 'Fünf Ergebnistabellen von NexGen Lab und die WhatsApp-Antwort des brasilianischen Käufers',
        captions: [
            'BPC-157 10 mg, Charge BC1126: 99,89 % Reinheit, 11,95 mg Nettomasse',
            'GHK-Cu 100 mg, Ipamorelin 10 mg und MOTS-c 40 mg: 99,40–99,96 % Reinheit',
            'GHK-Cu-Zeile vergrößert: 99,40 % Reinheit, 97,00 mg Nettomasse',
            'GLP TZ, Charge GLP2601126: 99,95 % Reinheit, 65,80 mg Nettomasse',
            'GLP RT, SS-31 und Tesamorelin: 99,17–99,95 % Reinheit',
            'Ergebnistabellen im Chatverlauf, vor der Antwort des Kunden',
            '„Sehr zufrieden mit den Ergebnissen“: nächste Bestellung und 100 kg unterwegs',
        ],
    },
    'fb-001': {
        heading: 'Analyse von Peptidproben: Reinheit und Netto-Masse',
        quote: 'hervorragende, hervorragende, hervorragende Reinheit und Netto-Masse',
        body: [
            'Nach sechs Testergebnissen hob der Käufer zwei Messwerte hervor: Reinheit und Netto-Masse. Seine WhatsApp-Nachricht enthält eine positive Bewertung beider Werte.',
            'Der Käufer betonte ausdrücklich die hervorragende Reinheit und Netto-Masse und kündigte an, in einigen Wochen eine größere Bestellung aufzugeben. Das Lob bezieht sich damit auf zwei konkrete Messwerte.',
        ],
        alt: 'Anonymisierte WhatsApp-Nachricht, die nach sechs Ergebnissen Reinheit und Netto-Masse lobt',
    },
    'fb-003': {
        heading: 'Lieferung von Forschungspeptiden: Paket in gutem Zustand erhalten',
        quote: 'Paket in sehr gutem Zustand erhalten, vielen Dank!',
        body: [
            'Nach Erhalt des Pakets schrieb der Käufer, es sei in sehr gutem Zustand angekommen, und freue sich bereits auf die nächste Bestellung.',
            'Der Screenshot beginnt mit einer Sendungsaktualisierung des Transporteurs. Danach bestätigt der Käufer den Erhalt mit eigenen Worten, nennt den Zustand des Pakets und kündigt eine weitere Bestellung an.',
        ],
        alt: 'Anonymisierter WhatsApp-Screenshot, der den guten Zustand des Pakets bestätigt',
    },
    'fb-004': {
        heading: 'Verpackung von Forschungspeptid-Fläschchen auf einem WhatsApp-Foto',
        quote: 'Perfekt',
        body: [
            'Der Austausch enthält ein Foto von Forschungsfläschchen in Kartons mit sichtbaren Etiketten. Der Kunde antwortete nach dem Foto mit „Perfekt“.',
            'Das Foto zeigt mehrere Kartons zusammen, darunter transparente Hüllen mit sichtbaren Verschlüssen und außen angebrachten Etiketten. Die kurze Antwort folgt direkt auf das Bild, was den Auslöser erkennen lässt.',
        ],
        alt: 'Anonymisierter WhatsApp-Screenshot mit verpackten Forschungsfläschchen und der Antwort des Kunden',
    },
    'fb-007': {
        heading: 'Kundenfeedback zu Retatrutid und eine Frage zur Herkunft',
        quote: 'Die Leute hier mögen Ihr Retatrutid wirklich sehr.',
        body: [
            'In einem portugiesischsprachigen WhatsApp-Chat äußerte der Käufer eine positive Meinung zu Retatrutid und fragte, welches Labor es liefert.',
            'Der Käufer sagte, seine Gruppe möge das Retatrutid und verglich es positiv mit anderen Produkten, die er verkauft hatte. Auf Nachfrage bestätigte er, dass er dieses Produkt meinte.',
        ],
        alt: 'Anonymisierter WhatsApp-Screenshot: Kundenkommentar zu Retatrutid',
    },
    'fb-006': {
        heading: 'Rückmeldung eines Käufers zu zwei Katalogprodukten',
        body: [
            'Der Käufer meldete sich per WhatsApp mit persönlichen Eindrücken zu zwei Katalogprodukten. Anschließend wurde gefragt, ob er Testergebnisse erhalten habe.',
            'Er bewertete beide Produkte positiv und bat das Team, so weiterzumachen. Auf die Frage nach Testergebnissen antwortete er mit Nein und erklärte, seine Eindrücke beruhten auf persönlicher Erfahrung.',
        ],
        alt: 'WhatsApp-Screenshot: Gespräch mit einem Käufer über die Produkte',
    },
    'fb-008': {
        heading: 'Weitergegebenes Feedback in einem Käufergespräch',
        body: [
            'In diesem WhatsApp-Austausch gab der Käufer positive Rückmeldungen anderer weiter und sagte, seine Gruppe wachse.',
            'Er ergänzte, das positive Feedback spreche auch für das Team. Das Team antwortete, es freue sich über die Rückmeldung.',
        ],
        alt: 'WhatsApp-Screenshot: Kunde teilt positives Feedback',
    },
    'fb-009': {
        heading: 'Kundenfeedback zu Kommunikation und laufender Betreuung',
        body: [
            'Der Austausch enthält eine vom Käufer weitergeleitete Nachricht. Darin dankt die Person dem Team für Beratung und laufende Betreuung.',
            'Die weitergeleitete Nachricht nennt Beratung und Betreuung neben dem positiven Produkturteil. Der Käufer erklärte, sie stamme von jemandem aus seiner Gruppe.',
        ],
        alt: 'WhatsApp-Screenshot: Kunde erwähnt die erhaltene Betreuung',
    },
    'fb-010': {
        heading: 'Kundenrückmeldung in einem WhatsApp-Gespräch',
        body: [
            'Der Screenshot zeigt einen Kunden, der nach einem früheren Austausch in das Gespräch zurückkehrt und persönliche Eindrücke teilt.',
            'Nach dem früheren Austausch kam der Kunde mit einem Update zurück und antwortete „Ja, sehr gut“. Das Team antwortete und bekräftigte sein Vertrauen in die Produktqualität.',
        ],
        alt: 'WhatsApp-Screenshot: Gespräch mit einem Kunden',
    },
};

/** id → { heading?, quote?, body?, alt?, captions? } for pt / fr / de. */
export const L10N = {
    pt: PT,
    fr: FR,
    de: DE,
};

export default L10N;
