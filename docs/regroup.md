# Regrouping (2026-12-16)

**Applied 2026-12-16**: 379 category moves (PATCH `groupID`), 7 groups created
(`Casa`, `Eletrônicos`, `Lazer`, `Papelaria`, `Mercado`, `Software`, plus
`Lazer (fitness)` created and deleted again — its 2 categories live in `Lazer`),
5 op moves, plus the Nissan Kicks fix (same day: `Coisas/Nissan Kicks Sense` 6
ops → `Nissan Kicks Sense 23/24/Manutenção`, `Carro/Emplacamento + IPVA` 1 op
("Kicks.", 2023-07-03) → `Nissan Kicks Sense 23/24/Emplacamento + IPVA`, and the
empty `Carro` group deleted; the real group name is `Nissan Kicks Sense
23/24`,
the flat export's `Group/Name` split had hidden it; `Coisas` keeps only
`Gasolina` 17 ops — later the same day moved to a new `Carro Alugado/Gasolina`
group, so `Coisas` is empty and later deleted together with its two unused categories
(`Cafeteira`, `Concurso`)). Verified: 24,805 ops, same per-year counts.

Resulting groups: `Casa` 509/117, `Mercado` 2,073/95 (incl.
`Mercado/Supermercado` 648, moved out of `Miscelânea`), `Comida` 2,901/19,
`Lazer` 303/23, `Farmácia` 718/88, `Eletrônicos` 158/26, `Saúde` 302/19,
`Papelaria` 47/13, `Vestuário e acessórios` 165/39, `Bebida` 814/14, `Software`
13/2 (`Software/Software` 5 from `Serviços` + `Software/Aplicativo` 8 from
`Coisas`). Also: `Coisas/Concurso` (1, TRT) → `Serviços/Inscrição` (the ENEM and
concurso fees were already there); `Ingresso/Bicicleta` (4, rentals) →
`Serviços/Bicicleta` (1); `Ingresso/Cinema` (63) → `Lazer/Cinema`. `Ingresso` is
left with 26 venue categories, 36 ops, to decide next. Still in `Coisas`: `Gasolina` 17 (left on purpose) and
`Nissan Kicks Sense` 6 (waiting for a target).

Keep the item-level categories; fix the groups. The group is what aggregates in
reports, so `Coisas/Pilhas` is fine as long as `Coisas` is not 1,151 ops of
everything. Moving a category between groups is one `PATCH /categories/:id` per
category (`grana categories update`, or `updateCategory`): ~180 PATCHes instead
of 1,425 operation PATCHes, and it covers all 16 years at once because
categories are global.

New groups to create: `Casa`, `Eletrônicos`, `Lazer`, `Papelaria`, `Mercado`.
Existing groups that grow: `Vestuário e acessórios`, `Bebida`, `Saúde`,
`Farmácia`. `Coisas` empties.

### Coisas → Casa (117 cats, 509 ops)

| ops | category                          |
| --- | --------------------------------- |
| 57  | Papel toalha                      |
| 23  | Tapete                            |
| 20  | Copo                              |
| 16  | Saco                              |
| 14  | Cadeira                           |
| 14  | Caixa                             |
| 14  | Incenso                           |
| 13  | Lixeira                           |
| 13  | Pratos                            |
| 12  | Travesseiro                       |
| 12  | Álcool                            |
| 11  | Descartáveis                      |
| 10  | Resistência                       |
| 9   | Lençol                            |
| 9   | Pano de prato                     |
| 9   | Pote                              |
| 8   | Cabide                            |
| 8   | Cesto                             |
| 8   | Chuveiro                          |
| 8   | Ducha higiênica                   |
| 8   | Flores                            |
| 7   | Bomba de água                     |
| 7   | Garrafão de água de 20l           |
| 7   | Jogo de cama                      |
| 7   | Toalha de rosto                   |
| 6   | Papel Alumínio                    |
| 6   | Talheres                          |
| 5   | Cortinas                          |
| 5   | Diversos                          |
| 5   | Fronha                            |
| 5   | Garrafa                           |
| 4   | Amolador de facas                 |
| 4   | Filme plástico                    |
| 4   | Filtro de papel                   |
| 4   | Frigideira                        |
| 4   | Panela                            |
| 4   | Para casa                         |
| 4   | Rosas                             |
| 4   | Tela metálica                     |
| 3   | Cadeado                           |
| 3   | Caneca                            |
| 3   | Capa para garrafão                |
| 3   | Capacho                           |
| 3   | Carvão                            |
| 3   | Decoração de Natal                |
| 3   | Desentupidor                      |
| 3   | Fita adesiva                      |
| 3   | Flanela                           |
| 3   | Isopor                            |
| 3   | Lugar americano                   |
| 2   | Abridor de latas                  |
| 2   | Bacia                             |
| 2   | Balde                             |
| 2   | Caixa de Fósforos                 |
| 2   | Cinzeiro                          |
| 2   | Cuba de gelo                      |
| 2   | Decoração de aniversário          |
| 2   | Edredom                           |
| 2   | Incensário                        |
| 2   | Placa                             |
| 2   | Porta copos                       |
| 2   | Porta escova de dentes            |
| 2   | Porta esponja e lava-louças       |
| 2   | Saia para cama                    |
| 2   | Suporte para TV                   |
| 2   | Tela Plástica                     |
| 2   | Tigela                            |
| 2   | Toalha de mesa                    |
| 2   | Tábua de corte                    |
| 2   | Vela                              |
| 2   | Verniz                            |
| 1   | Alfinete de segurança             |
| 1   | Assento sanitário                 |
| 1   | Bóia                              |
| 1   | Cano                              |
| 1   | Capa para colchão                 |
| 1   | Capa para mesa                    |
| 1   | Capa para travesseiro             |
| 1   | Cavalete                          |
| 1   | Churrasqueira                     |
| 1   | Colher de pau                     |
| 1   | Corda de Varal                    |
| 1   | Cortina para banheiro             |
| 1   | Cumbuca                           |
| 1   | Desumidificador                   |
| 1   | Dosador                           |
| 1   | Escorredor de louça               |
| 1   | Escova do esfregão                |
| 1   | Espremedor de limão               |
| 1   | Fechadura                         |
| 1   | Ganchos                           |
| 1   | Inseticida                        |
| 1   | Lixa                              |
| 1   | Manta para churrasco              |
| 1   | Odorizador                        |
| 1   | Omeleteira                        |
| 1   | Organizador                       |
| 1   | Paliteiro                         |
| 1   | Pincel                            |
| 1   | Porta louça secando               |
| 1   | Porta talheres                    |
| 1   | Porta toalha de papel             |
| 1   | Prateleira                        |
| 1   | Pregador                          |
| 1   | Pulverizador                      |
| 1   | Ralador                           |
| 1   | Sacos para lavar roupas delicadas |
| 1   | Spray Limpa-tudo Tek Bond         |
| 1   | Suporte para quadros              |
| 1   | Tarugo de poliuretano             |
| 1   | Trava flexível                    |
| 1   | Tupperware                        |
| 1   | Tábua de passar                   |
| 1   | Varal de cho                     |
| 1   | Veda Porta                        |
| 1   | Xícara                            |
| 1   | Árvore de Natal                   |

### Coisas → Eletrônicos (26 cats, 158 ops)

| ops | category                                |
| --- | --------------------------------------- |
| 31  | Fone de ouvido                          |
| 26  | Pilhas                                  |
| 25  | Telefone                                |
| 13  | Capa para Celular                       |
| 7   | Extensão Elétrica                       |
| 7   | Smartwatch                              |
| 6   | Lâmpada                                 |
| 5   | Adaptador                               |
| 5   | Adaptador Bluetooth para fone de ouvido |
| 5   | Tripé para celular                      |
| 4   | Benjamim                                |
| 3   | Cabo elétrico                           |
| 3   | Fonte                                   |
| 3   | Identificador de Chamadas               |
| 2   | Pendrive                                |
| 2   | Pilhas recarregveis                    |
| 2   | Ring light                              |
| 1   | Adaptador saída dupla para fone.        |
| 1   | Antena                                  |
| 1   | Base de carregamento                    |
| 1   | Capa impermevel para telefone          |
| 1   | Carregador de pilhas                    |
| 1   | Conector                                |
| 1   | Drone                                   |
| 1   | Hélice para drone Tello                 |
| 1   | Ventilador de pescoço                   |

### Coisas → Lazer (21 cats, 301 ops)

| ops | category                |
| --- | ----------------------- |
| 135 | Livro                   |
| 77  | Jogo                    |
| 17  | Patins                  |
| 16  | Brinquedo               |
| 9   | Revista                 |
| 8   | Bilhete de Loteria      |
| 6   | Bola                    |
| 6   | Jornal                  |
| 6   | Sex Toys                |
| 4   | DVD                     |
| 3   | Equipamento de proteção |
| 3   | Rifa                    |
| 2   | Cordas de Violão        |
| 2   | Mega Sena da Virada     |
| 1   | Capacete                |
| 1   | Dados Nerf              |
| 1   | Halteres                |
| 1   | Kit Frescobol           |
| 1   | Pipa                    |
| 1   | Suporte para violão     |
| 1   | Tarracha para violão    |

### Coisas → Vestuário e acessórios (20 cats, 46 ops)

| ops | category                    |
| --- | --------------------------- |
| 7   | Óculos                      |
| 5   | Esmalte                     |
| 4   | Guarda-Chuva                |
| 4   | Mala                        |
| 3   | Jóia                        |
| 3   | Mochila de Viagem           |
| 3   | Óculos Escuros              |
| 2   | Bolsa                       |
| 2   | Brincos                     |
| 2   | Corrente                    |
| 2   | Maquiagem                   |
| 1   | Acetona                     |
| 1   | Bronzeador                  |
| 1   | Colar                       |
| 1   | Faixa de tecido             |
| 1   | Lentes de contato coloridas |
| 1   | Pinça                       |
| 1   | Protetor de documento       |
| 1   | Raspador de calcanhar       |
| 1   | Óculos de proteção          |

### Coisas → Papelaria (13 cats, 47 ops)

| ops | category          |
| --- | ----------------- |
| 12  | Papelaria         |
| 7   | Papel             |
| 6   | Adesivo           |
| 6   | Cola              |
| 4   | Caneta            |
| 2   | Feltro adesivo    |
| 2   | Lápis de cor      |
| 2   | Pasta             |
| 2   | Quadro branco     |
| 1   | Envelope          |
| 1   | Estojo            |
| 1   | Imã               |
| 1   | Marcador de livro |

### Coisas → Bebida (1 cats, 56 ops)

| ops | category |
| --- | -------- |
| 56  | Gelo     |

### Coisas → Saúde (1 cats, 2 ops)

| ops | category               |
| --- | ---------------------- |
| 2   | Cortador de comprimido |

### Comida → Mercado (94 cats, 1425 ops)

| ops | category           |
| --- | ------------------ |
| 157 | Pimenta            |
| 139 | Banana             |
| 83  | Carne              |
| 81  | Queijo             |
| 79  | Queijo ralado      |
| 78  | Nescau Light em pó |
| 67  | Manteiga           |
| 66  | Leite em Pó        |
| 61  | Frango             |
| 57  | Ovo                |
| 31  | Melão              |
| 31  | Sardinha           |
| 29  | Enlatado           |
| 29  | Peito de peru      |
| 26  | Tempero            |
| 23  | Macarrão           |
| 23  | Molho de alho      |
| 21  | Cebola             |
| 19  | Adoçante           |
| 17  | Azeite             |
| 17  | Açúcar             |
| 17  | Batata             |
| 12  | Molho Shoyu        |
| 11  | Mostarda           |
| 11  | Nescau             |
| 10  | Arroz              |
| 10  | Creme de leite     |
| 10  | Feijão             |
| 9   | Ovo de Codorna     |
| 9   | Sal                |
| 8   | Alho               |
| 8   | Comida congelada   |
| 8   | Condimentos        |
| 8   | Vinagre            |
| 7   | Aveia              |
| 7   | Cenoura            |
| 7   | Limão              |
| 7   | Maionese           |
| 7   | Tomate             |
| 6   | Caldo              |
| 6   | Milho              |
| 5   | Fruta              |
| 5   | Mamão              |
| 5   | Sal grosso         |
| 4   | Cereal             |
| 4   | Margarina          |
| 4   | Mel                |
| 4   | Molho              |
| 4   | Molho de Tomate    |
| 4   | Uva                |
| 4   | Óleo               |
| 3   | Azeitona           |
| 3   | Beterraba          |
| 3   | Calabresa          |
| 3   | Castanha do Par   |
| 3   | Cup Noodles        |
| 3   | Laranja            |
| 3   | Legumes            |
| 3   | Maçã               |
| 2   | Alface             |
| 2   | Bacon              |
| 2   | Batata palha       |
| 2   | Coentro            |
| 2   | Cogumelo           |
| 2   | Farinha láctea     |
| 2   | Kani               |
| 2   | Leite fermentado   |
| 2   | Linguica           |
| 2   | Melancia           |
| 2   | Peixe              |
| 1   | Abacate            |
| 1   | Abacaxi            |
| 1   | Alho poró          |
| 1   | Cavalinhas         |
| 1   | Corante            |
| 1   | Couve              |
| 1   | Farinha de trigo   |
| 1   | Goma               |
| 1   | Hortelã            |
| 1   | Ketchup            |
| 1   | Linguiça           |
| 1   | Maizena            |
| 1   | Manga              |
| 1   | Massa de cupuau   |
| 1   | Molho para Salada  |
| 1   | Orégano            |
| 1   | Paio               |
| 1   | Panetone           |
| 1   | Pêra               |
| 1   | Salame             |
| 1   | Shake de Proteína  |
| 1   | Tangerina          |
| 1   | Toddy Light em pó  |
| 1   | Vegetais           |

### Comida → Comida (19 cats, 2901 ops)

| ops  | category        |
| ---- | --------------- |
| 1058 | Almoço          |
| 339  | Sanduíche       |
| 335  | Jantar          |
| 311  | Pizza           |
| 224  | Pão             |
| 207  | Lanche          |
| 161  | Sopa            |
| 68   | Café da Manhã   |
| 66   | Sushi           |
| 34   | Churrasco       |
| 30   | Açaí            |
| 23   | Comida Pronta   |
| 13   | Torrada         |
| 12   | Sobremesa       |
| 8    | Salada          |
| 6    | Caranguejo      |
| 3    | Camarão         |
| 2    | Prato Verão     |
| 1    | Frito/Empanado. |

### Saúde → Farmácia (81 cats, 675 ops)

| ops | category                         |
| --- | -------------------------------- |
| 114 | Remédio                          |
| 75  | Marevan 5mg                      |
| 74  | Engov                            |
| 50  | Hidroxicloroquina 400mg          |
| 39  | Dramim 50g                       |
| 28  | Azatioprina 50mg                 |
| 25  | Vonau Flash 8mg                  |
| 19  | Sany D 7000                      |
| 19  | Vitergan Master                  |
| 15  | Oxalato de Escitalopram          |
| 12  | Merthiolate ou similar           |
| 10  | Prednisona                       |
| 9   | Hirudoid                         |
| 8   | Fluviral                         |
| 8   | Omeprazol 20mg                   |
| 8   | Vitamina D 14000UI               |
| 7   | Bup XL 150mg                     |
| 7   | Bup XL 300mg                     |
| 7   | Dramim 100mg                     |
| 7   | Lexapro 10mg                     |
| 7   | Melatonina                       |
| 7   | Valerato de betametasona         |
| 6   | Addera + Imunidade               |
| 6   | Canabidiol Mantecorp 23,75mg/ml  |
| 5   | Donaren 50mg                     |
| 4   | Avamys                           |
| 4   | Desloratadina                    |
| 4   | Neutrofer                        |
| 4   | Patz                             |
| 4   | Vitamina                         |
| 4   | Voextor 10mg 30cp                |
| 3   | AAS                              |
| 3   | Addera +cabelo e unhas           |
| 3   | Anticoncepcional                 |
| 3   | Dipirona                         |
| 3   | Nebacetin 15g                    |
| 3   | Neosaldina                       |
| 3   | Xarope para tosse                |
| 2   | Actine                           |
| 2   | Addera D3                        |
| 2   | Alivium 200mg Gotas 20ml         |
| 2   | Anticoagulante                   |
| 2   | Antiácido                        |
| 2   | Benalet                          |
| 2   | DPrev 7000 UI                    |
| 2   | Dersani                          |
| 2   | Dramin 25mg                      |
| 2   | Naldecon                         |
| 2   | Paracetamol                      |
| 2   | Ponstan                          |
| 2   | Puran 75                         |
| 2   | VapoRub                          |
| 2   | Vicky                            |
| 1   | Antiinflamatório                 |
| 1   | Atroveran                        |
| 1   | Bicarbonato de sódio             |
| 1   | Buscopan Simples                 |
| 1   | Cetoconazol+beta+neo             |
| 1   | Cetop 20mg/ml 20ml               |
| 1   | Clonazepam 0,5mg 60cp            |
| 1   | Clonazepam 0.5mg 30cp            |
| 1   | Cloridrato de clindamicina       |
| 1   | Creme Fenergan 20mg/g 30g        |
| 1   | Deflazacorte 30mg                |
| 1   | Depura 7000                      |
| 1   | Dersani Genérico                 |
| 1   | Dersani Hidrogel com alginato    |
| 1   | Fluzap Spray 50ml                |
| 1   | Gelol                            |
| 1   | Hexomedine                       |
| 1   | Iodopovidona                     |
| 1   | Iruxol                           |
| 1   | Loceryl 50mg/ml                  |
| 1   | Luftal Gotas 30ml                |
| 1   | Omeprazol 10mg                   |
| 1   | Paracetamol + fosfato de codeína |
| 1   | Prysma                           |
| 1   | Revoc 100mg                      |
| 1   | Rivotril 2,5mg/ml 20ml           |
| 1   | Seki 3,54mg/ml 120ml             |
| 1   | Ácido Fólico 5mg                 |

### Saúde → Saúde (18 cats, 300 ops)

| ops | category               |
| --- | ---------------------- |
| 153 | Plano de saúde         |
| 33  | Consulta Médica        |
| 23  | Psiquiatra             |
| 22  | Psicóloga              |
| 18  | Preservativos          |
| 13  | Lentes de Contato      |
| 8   | Protetor Solar         |
| 7   | Exame laboratorial     |
| 4   | Balança                |
| 4   | Máscara                |
| 4   | Termômetro             |
| 3   | Xampu Dercos Intensive |
| 2   | Máscara relaxante      |
| 2   | Oftalmologista         |
| 1   | Aferidor de presso    |
| 1   | Autoteste de COVID-19. |
| 1   | Bota ortopdica        |
| 1   | Creme para cabelo      |

### Saúde → Lazer (fitness) (2 cats, 2 ops)

| ops | category         |
| --- | ---------------- |
| 1   | Elíptico         |
| 1   | Máquina de remar |

## Misplaced, for a decision

| ops | category           | guess                                                                        |
| --- | ------------------ | ---------------------------------------------------------------------------- |
| 17  | Gasolina           | the car group (`Nissan Kicks…/24/Gasolina aditivada` or `Opala/Combustível`) |
| 8   | Aplicativo         | `Serviços` (app purchases: drone app, Buzzkill, App Lock)                    |
| 6   | Nissan Kicks Sense | `Nissan Kicks Sense 23/24/Acessórios`? (Reparos, Revisão, Partes)            |
| 1   | Concurso           | ?                                                                            |

## Notes

- `Gelo` (56 ops) mostly comes with beer ("Zé.") → `Bebida`.
- `Álcool` (12) bought at pharmacies → `Casa` (or `Farmácia`?).
- `Equipamento de proteção` (protetor de quadril, joelheiras, caneleira) +
  `Capacete` → `Lazer`.
- `Miscelânea/Supermercado` (648 ops, the only category in `Miscelânea`) is not
  in this pass: if the ingredient split is agreed, it belongs in `Mercado` too.
- `Farmácia` stops being a separate concept and becomes the meds group (81
  categories, 675 ops); `Saúde` keeps plans, consultations, exams, devices,
  personal care.
- The two exercise machines (`Elíptico`, `Máquina de remar`) are in
  `Lazer (fitness)`.
