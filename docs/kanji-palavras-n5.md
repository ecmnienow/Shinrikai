# Forma em kanji para palavras escritas só com kanjis N5

**Aplicado em 2026-11-28** no banco local `SHINRIKAI_LEGADO.FDB`, no banco do Docker (`shinrikai.fdb`) e no banco do Azure (VM `vm-shinrikai-db`), pelo script [database/import/kanji-palavras-n5.sql](../database/import/kanji-palavras-n5.sql). No Azure, antes dele, foi aplicado [database/import/leituras-faltantes-n5.sql](../database/import/leituras-faltantes-n5.sql), que até então só estava no local e no Docker. Backups de antes (gbak) em `database/data/backup-2026-11-28-antes-kanji-palavras/` (local e Docker) e em `/srv/firebird/backup-2026-11-28-antes-kanji-palavras.fbk` na VM do Azure. Depois da aplicação, vocabulário e kanjis do Azure e do Docker conferem pelo mesmo checksum. Resultado: 1424 palavras (a 804 foi excluída), das quais 1042 continuam sem forma em kanji.

Das 1425 palavras do vocabulário, 1156 não tinham nenhuma forma em kanji cadastrada (`VCB_KANJI_1/2/3` nulos). Destas, **114** têm uma escrita usual que usa **apenas os 103 kanjis N5** (mais kana). **113** receberam essa escrita em `VCB_KANJI_1`. Nas 4 palavras cuja forma 2 tem o mesmo kanji, ela também foi para `VCB_KANJI_2`. A 114ª, にっほん (804), era uma duplicata com erro de digitação e foi excluída (ver o fim deste documento). Com isso, essas palavras aparecem em kanji no estudo de vocabulário com "Usar kanji" e entram na transcrição.

As escritas foram escolhidas a partir de conhecimento de japonês, sem consulta a uma fonte externa. Um script conferiu que todo kanji da coluna "Kanji proposto" está na lista N5 e que o kana e o ID batem com o banco.

## Resumo por assunto

| Assunto | Palavras |
|---|---|
| contagem | 39 |
| outros | 12 |
| pessoas | 12 |
| tempo | 11 |
| verbos | 7 |
| advérbios | 6 |
| idiomas | 5 |
| natureza | 5 |
| estação | 4 |
| escola | 3 |
| casa | 2 |
| países | 2 |
| adjetivos | 1 |
| atividades | 1 |
| eletrônicos | 1 |
| lugares | 1 |
| partes do corpo | 1 |
| pronomes | 1 |
| **Total** | **114** |

## contagem (39)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 460 | いち | um | **一** |  |
| 461 | に | dois | **二** |  |
| 462 | さん | três | **三** |  |
| 463 | よん | quatro | **四** |  |
| 464 | ご | cinco | **五** |  |
| 465 | ろく | seis | **六** |  |
| 466 | なな | sete | **七** |  |
| 467 | はち | oito | **八** | forma 2 (animais, abelha) fica sem kanji: abelha é 蜂 |
| 468 | きゅう | nove | **九** |  |
| 545 | とお | dez | **十** | leitura とお |
| 470 | ひゃく | cem | **百** |  |
| 479 | せん | mil | **千** |  |
| 471 | にひゃく | duzentos | **二百** |  |
| 472 | さんびゃく | trezentos | **三百** |  |
| 473 | よんひゃく | quatrocentos | **四百** |  |
| 474 | ごひゃく | quinhentos | **五百** |  |
| 475 | ろっぴゃく | seiscentos | **六百** |  |
| 476 | ななひゃく | setecentos | **七百** |  |
| 477 | はっぴゃく | oitocentos | **八百** |  |
| 478 | きゅうひゃく | novecentos | **九百** |  |
| 480 | にせん | dois mil | **二千** |  |
| 481 | さんぜん | três mil | **三千** |  |
| 482 | よんせん | quatro mil | **四千** |  |
| 483 | ごせん | cinco mil | **五千** |  |
| 484 | ろくせん | seis mil | **六千** |  |
| 485 | ななせん | sete mil | **七千** |  |
| 486 | はっせん | oito mil | **八千** |  |
| 533 | いちねん | um | **一年** |  |
| 534 | にねん | dois | **二年** |  |
| 535 | さんねん | três | **三年** |  |
| 490 | さんにん | três | **三人** |  |
| 525 | いっしゅうかん | um | **一週間** |  |
| 526 | にしゅうかん | dois | **二週間** |  |
| 527 | さんしゅうかん | três | **三週間** |  |
| 528 | いっかげつ | um | **一か月** | か em kana, como é usual |
| 529 | にかげつ | dois | **二か月** | か em kana |
| 532 | さんかげつ | três | **三か月** | か em kana |
| 530 | ろっかげつ | seis | **六か月** | か em kana |
| 531 | はっかげつ | oito | **八か月** | か em kana |

## outros (12)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 1110 | いっしょう | toda a vida, vida | **一生** |  |
| 1116 | かいわ | conversação, diálogo | **会話** |  |
| 1333 | きぶん | sentimento, disposição | **気分** |  |
| 1108 | さゆう | esquerda e direita | **左右** |  |
| 1113 | じょうげ | cima e baixo, subir e descer | **上下** |  |
| 1244 | じんせい | vida | **人生** |  |
| 1216 | すいどう | água canalizada, fornecimento de água | **水道** |  |
| 861 | にゅうがく | matrícula | **入学** |  |
| 862 | にゅうかい | inscrição | **入会** |  |
| 1240 | はなし | história, conversa | **話** |  |
| 1219 | やまみち | trilha, caminho da montanha | **山道** |  |
| 145 | なにか | algo, alguma coisa | **何か** |  |

## pessoas (12)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 412 | おかあさん | mãe | **お母さん** |  |
| 415 | おとうさん | pai | **お父さん** |  |
| 553 | がいこくじん | estrangeiro | **外国人** |  |
| 706 | じょし | garota | **女子** |  |
| 707 | だんし | garoto | **男子** |  |
| 703 | こびと | anão | **小人** | leitura こびと (não しょうじん) |
| 441 | だいがくせい | universitário | **大学生** |  |
| 1222 | にんげん | humano | **人間** |  |
| 8 | ひとりで | sozinho | **一人で** |  |
| 179 | アメリカじん | americano | **アメリカ人** |  |
| 350 | ドイツじん | alemão | **ドイツ人** |  |
| 160 | ブラジルじん | brasileiro | **ブラジル人** |  |

## tempo (11)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 637 | いちにちじゅう | ao longo do dia, dia inteiro | **一日中** |  |
| 866 | ことし | este ano | **今年** | leitura especial (jukujikun) |
| 938 | こんげつ | este mês | **今月** |  |
| 521 | じゅういちにち | dia 11 | **十一日** |  |
| 522 | じゅうよっか | dia 14 | **十四日** |  |
| 511 | ついたち | dia 1 | **一日** | leitura especial (jukujikun) |
| 1097 | とき | tempo | **時** |  |
| 524 | にじゅうよっか | dia 24 | **二十四日** |  |
| 523 | はつか | dia 20 | **二十日** | leitura especial (jukujikun) |
| 512 | ふつか | dia 2 | **二日** |  |
| 1366 | ほんじつ | hoje | **本日** |  |

## verbos (7)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 711 | いきる | viver | **生きる** |  |
| 770 | いれる | colocar, introduzir | **入れる** |  |
| 220 | だす | entregar, mandar, enviar, apresentar, tirar | **出す** |  |
| 886 | でかける | sair | **出かける** | かける em kana |
| 355 | でんわをかける | telefonar | **電話をかける** | só 電話 em kanji |
| 869 | みえる | ver-se, avistar | **見える** |  |
| 1123 | のぼる | subir | **上る** | também se escreve 登る (escalar) |

## advérbios (6)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 38 | うしろに | atrás | **後ろに** |  |
| 39 | したに | em baixo | **下に** |  |
| 37 | まえに | em frente, antes de | **前に** |  |
| 40 | なかに | dentro | **中に** |  |
| 75 | ときどき | às vezes | **時々** | 々 repete o kanji anterior |
| 199 | なにも | nada | **何も** |  |

## idiomas (5)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 1271 | こくご | língua nativa, língua natural | **国語** |  |
| 356 | ちゅうごくご | chinês | **中国語** |  |
| 420 | イタリアご | italiano | **イタリア語** |  |
| 416 | フランスご | francês | **フランス語** |  |
| 357 | ポルトガルご | português | **ポルトガル語** |  |

## natureza (5)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 752 | おがわ | arroio, córrego, riacho | **小川** | também na forma 2 (natureza, rio) |
| 794 | くうき | ar, atmosfera | **空気** |  |
| 425 | つき | lua | **月** | também na forma 2 (tempo, mês) |
| 1172 | とうざいなんぼく | norte sul leste oeste | **東西南北** |  |
| 426 | ひ | fogo | **火** |  |

## estação (4)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 1039 | きたぐち | entrada norte | **北口** |  |
| 1037 | にしぐち | entrada oeste | **西口** |  |
| 1036 | ひがしぐち | entrada leste | **東口** |  |
| 1038 | みなみぐち | entrada sul | **南口** |  |

## escola (3)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 1135 | こうこうせい | estudante do ensino médio | **高校生** |  |
| 1115 | こうちょうせんせい | diretor, diretor de escola | **校長先生** |  |
| 1268 | よみかき | leitura e escrita | **読み書き** |  |

## casa (2)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 418 | おかね | dinheiro | **お金** | também na forma 2 (natureza, ouro) |
| 639 | かね | dinheiro | **金** | também na forma 2 (natureza, ouro) |

## países (2)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 804 | にっほん | Japão | ~~日本~~ | **excluída**: duplicata de にほん (287) com erro de digitação |
| 805 | にっぽん | Japão | **日本** |  |

## adjetivos (1)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 710 | なま | cru | **生** |  |

## atividades (1)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 509 | やすみ | descanso, repouso, férias, feriado | **休み** |  |

## eletrônicos (1)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 397 | でんき | eletricidade, luz | **電気** |  |

## lugares (1)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 748 | おおぞら | céu, paraíso | **大空** |  |

## partes do corpo (1)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 844 | てのひら | palma da mão | **手のひら** | também se escreve 掌 |

## pronomes (1)

| ID | Kana | Tradução | Kanji proposto | Observação |
|---|---|---|---|---|
| 324 | なん | o que, qual | **何** | mesmo kanji de なに |

## Ficaram de fora

- **Kanji fora do N5:** a maioria das 1156 palavras. Exemplos dos adjetivos: 軽い, 近い, 遠い, 広い, 悪い, 大切, 大変, 本当, 全部. Também 朝, 夕, 牛, 鳥, 茶 e 早 não estão na lista N5, então ficam de fora 朝ご飯, 夕方, 牛乳, 小鳥, お茶, 早く etc.
- **Escrita mista com kanji acima do N5:** 気を付ける, 取りに行く, 雨が降る, 雪が降る.
- **O kanji N5 não é o usual para o sentido cadastrado:**
  - たてる ("construir") é 建てる, não 立てる.
  - おりる ("sair" do veículo) é 降りる, não 下りる.
  - ほか ("outro") é 他; 外 é raro nesse sentido.
- **Palavras escritas normalmente em kana:** こんにちは (今日は).

## Contadores fora do N5: numeral em kanji, contador em kana

Nas palavras de contagem cujo contador não é N5 (台, 枚 e 回; na maioria das listas, N4), o numeral é escrito em kanji e o contador fica em kana, como já é feito em 一か月. Assim o aluno do N5 estuda os numerais. O contador em kanji (一台, 一枚, 一回) fica para quando os kanjis do N4 em diante forem cadastrados.

Aplicado em 2026-11-28 no banco local, no Docker e no Azure pelo script [database/import/kanji-contadores-n5.sql](../database/import/kanji-contadores-n5.sql), com backups de antes em `database/data/backup-2026-11-28-antes-contadores/` (local e Docker) e em `/srv/firebird/backup-2026-11-28-antes-contadores.fbk` na VM do Azure. Os três bancos conferem pelo mesmo checksum de vocabulário e kanjis. As 10 palavras se dividem com as leituras já cadastradas (六 ろっ vem de ろく com っ).

| ID | Kana | Tradução | Kanji |
|---|---|---|---|
| 491 | いちだい | um | **一だい** |
| 492 | にだい | dois | **二だい** |
| 493 | さんだい | três | **三だい** |
| 494 | いちまい | um | **一まい** |
| 495 | にまい | dois | **二まい** |
| 496 | さんまい | três | **三まい** |
| 499 | いっかい | um | **一かい** |
| 500 | にかい | dois | **二かい** |
| 502 | さんかい | três | **三かい** |
| 501 | ろっかい | seis | **六かい** |

Resultado: 1424 palavras, das quais 1032 continuam sem forma em kanji.

## Escrita no nível do aluno

Desde 2026-12-01 a forma gravada é a usual, com todos os kanjis, e o estudo de vocabulário e a transcrição a escrevem no nível do aluno (`ReadingRequirements.Write`, aplicado pelos serviços de estudo do Vocabulary com `KanjiWritingService.cs`, a partir do nível que o controller passa): kanji acima do nível vira o kana que tem na palavra. Kanji sem nível conta como N1; aluno sem nível vê só os kanjis do N5. Se a palavra não se divide kanji a kanji (kanji sem cadastro, leitura faltando), ela só aparece em kanji quando todos os kanjis estão no nível; senão aparece em kana. Na transcrição, a palavra que fica só em kana sai da lista. Na correção em japonês com kanji, a resposta certa é a forma escrita no nível.

Aplicado no banco local e no Docker pelo script [database/import/kanji-escrita-por-nivel.sql](../database/import/kanji-escrita-por-nivel.sql), com backups de antes em `database/data/backup-2026-12-01-antes-escrita-por-nivel/`. No Azure ainda não.

| ID | Kana | Gravado | N5 | N1 |
|---|---|---|---|---|
| 1101 | しんぶんし | 新聞紙 | 新聞し | 新聞紙 |
| 222 | とりにいく | 取りに行く | とりに行く | 取りに行く |
| 666 | あめがふる | 雨が降る | 雨がふる | 雨が降る |
| 1152 | ゆきがふる | 雪が降る | ゆきがふる | 雪が降る |
| 1184 | ゆうかん | 夕刊 | ゆうかん (刊 sem cadastro) | ゆうかん |
| 797 | きをつける | 気を付ける | きをつける (付 sem cadastro) | きをつける |
| 491–493 | いちだい… | 一台, 二台, 三台 | 一だい… | 一台… |
| 499–502 | いっかい… | 一回, 二回, 三回, 六回 | 一かい… | 一回… |

Os contadores com 枚 continuam gravados como 一まい: 枚 não está cadastrado. Palavras antigas com kanji sem cadastro (一緒に, 珍しい, 否定的な) passaram a aparecer em kana até o kanji ser cadastrado.

## Impacto na leitura de kanji por nível

A sessão de leitura N5 pede as leituras que as palavras de nível N5 usam. Uma palavra é N5 quando todos os seus kanjis são N5, o que vale para todas as desta lista. Por isso a sessão N5 passa a exigir leituras que antes nenhuma palavra N5 usava, por exemplo:

- 一 いっ, 六 ろっ, 八 はっ (com sokuon);
- 百 びゃく/ぴゃく, 千 ぜん (com rendaku);
- 外 がい, 校 こう, 道 どう.

As 113 palavras foram divididas kanji a kanji com o próprio `ReadingRequirements.Align`. Com as leituras de antes, 9 não se dividiam. Para 4 delas faltava uma leitura legítima, que o script cadastrou (mesma convenção de `database/import/leituras-faltantes-n5.sql`):

| Kanji | Leitura nova | Palavra |
|---|---|---|
| 小 | お (o) | 小川 おがわ |
| 西 | さい (sai), aceita sonorizada | 東西南北 とうざいなんぼく |
| 中 | じゅう (juu) | 一日中 いちにちじゅう |
| 上 | のぼ (nobo) | 上る のぼる |

As outras 5 são leituras especiais da palavra inteira (jukujikun) e ficam na lista de palavras não decompostas da página de kanjis do professor, como já acontecia com 今日: 一人 ひとり(で), 今年 ことし, 一日 ついたち, 二十日 はつか, 二日 ふつか. Elas não exigem leitura nenhuma na sessão.

## Duplicata excluída

- **804 にっほん** (romaji `nihhon`, Japão, países): erro de digitação de にほん. Já existiam 287 にほん (日本) e 805 にっぽん, que agora também tem 日本. A 804 não tinha registro de aluno em `VOC_MONITOR` nem em `TRL_MONITOR`.
