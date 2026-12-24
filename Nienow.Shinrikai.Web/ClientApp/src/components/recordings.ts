/**
 * As gravações da sonoplastia (public/sounds/<nome>.ogg), todas em domínio público (CC0), do Freesound: título, autor e
 * número, e o que é preciso saber para tocá-las. Salvo as marcadas com *, foram recortadas e niveladas: o trecho mais alto
 * de cada uma fica em -10 dB RMS. O nome novo entra aqui e o compilador cobra quem errar um.
 */
export type Recording =
  | 'alarm-klaxon' // laço: "Alarms.wav", pointparkcinema (407240); alarme de painel, um toque a cada 1,45 s
  | 'anvil' // 4 trechos a cada 0,85 s: "Rubber Metal Wood Impact Collision Bang", qubodup (54850); martelo em ferro: batida seca de forja, rebite ou placa
  | 'arcs' // sete arcos a cada 0,6 s: "Electricity Sound", NachtmahrTV (556717); "Welding_Electric Sparks", weaveofkev (396240)
  | 'arm-motor' // * "Electric motor engine start stop", kentspublicdomain (476943); firme de 0,1 a 5 s, depois para
  | 'arm-turret' // * "Tank Turret Rotate", KieranKeegan (418881); um giro de 1,1 s que para no fim, 11 dB mais baixo
  | 'arrow-hit' // "CompoundBow_CloseTarget.wav", MHockett (249160); flecha que crava no alvo
  | 'baby-cry' // 3 trechos a cada 3,4 s: "Baby Cry.wav", Adam_N (346663); "baby cry.wav", nektaria909 (393769); bebê chorando; longe e molhado, o filho da ubume
  | 'beads' // 3 trechos a cada 0,8 s: "Maraca.mp3", Yin_Yang_Jake007 (415300); maraca: contas do juzu
  | 'bees' // laço: "beehive1.mp3", Faceonmars (94891); enxame de abelhas; mais grave, nuvem de gafanhotos
  | 'bell-hand' // "Hand Bell.wav", WebbFilmsUK (200318); sineta de mão sacudida
  | 'bell-iron' // "town_bell 2.wav", Zixem (69511); sino pequeno batido uma vez: hanshō, o sino de alarme das torres de vigia
  | 'bell-rin' // "singingbowlstruck1.wav", Coleco (59158); tigela pequena batida: rin do altar
  | 'bell-temple' // "Medium bowl.wav", airtaxi (76887); tigela tibetana mais grave: faz de sino de templo (bonshō)
  | 'bellow-ox' // 3 trechos a cada 2,45 s: "Cow moos", josephsardin (177253); mugido de vaca; bem mais grave (x0,4 a 0,55), o ushi-oni ou o minotauro
  | 'belly-poko' // 4 trechos a cada 0,6 s: "ghe_4.wav", mmiron (130411); "ghe_8.wav", mmiron (130414); "ghe.wav", mmiron (130406); "36.flac", soneproject (422315); a mesma pele abafada, seca: a batida curta da pança (poko)
  | 'belly-pon' // 4 trechos a cada 1,4 s: "ghe_2.wav", mmiron (130405); "ghe_3.wav", mmiron (130404); "ghe_7.wav", mmiron (130408); "ghe_5.wav", mmiron (130410); o bordão da tabla, aberto e soando: a pança do tanuki (pon)
  | 'bike-bell' // "bikebellsuccessive.wav", RoofDog (78984); campainha de bicicleta, quatro toques
  | 'bird-wren' // 4 trechos a cada 2,1 s: "Bird Chirps", smokeyvw (427893); carriça: canto rápido e agudo, o misosazai dos riachos de mata
  | 'birds-field' // laço: "general birdsong.wav", keweldog (223127); vários pássaros de campo (América do Norte): tarde de verão
  | 'biwa' // 2 trechos a cada 2,95 s: "Sitar 01.wav", zgump (87435); "Sitar 02.wav", zgump (87436); cítara indiana uma oitava abaixo: faz de biwa, com o zumbido (sawari) da corda no traste
  | 'blade-ring' // "Sword.wav", hello_flowers (37596); lâmina batida que zune
  | 'blade-scrape' // 7 trechos a cada 0,5 s: "sharpen_1.wav", Snapper4298 (175963); faca na chaira: lâmina correndo no aço; mais grave, lâmina grande
  | 'boil' // laço: "violentBoilingLoop.aif", tedthetrumpet (16584); fervura violenta, grave
  | 'bones-break' // "Cracks.wav", JarredGibb (219042); quatro segundos de coisas quebrando; o mais forte em 1,8 a 2,2 s
  | 'bones-crack' // 4 trechos a cada 1,05 s: "Crunching Bones.wav", spookymodem (249811); "Bones Crack.wav", Kane53126 (257926); osso trincando e quebrando
  | 'bones-rattle' // "Rattling Bones.wav", spookymodem (202102); ossos chacoalhando sem parar; tocar por trechos (offset)
  | 'boom-1' // "explosion_big_02", derplayer (587193)
  | 'boom-2' // "explosion_big_01", derplayer (587194)
  | 'boom-far' // "Huge Explosion Part 3 - Long Crash", bevibeldesign (366086)
  | 'boom-rubble' // "Explosion and Rubble/Debris" (132929); de 3 s em diante, só os destroços
  | 'bow-release' // "CompoundBow_CloseTarget.wav", MHockett (249160); a corda do arco largada: um estalo de 0,1 s
  | 'brass-call' // 4 trechos a cada 3,7 s: "F Horn - sustain - A3 (MOHorn_sus_A2_v3_1.wav)", Samulis (373261); "Tenor Trombone - vibrato sustain - G3 (tenortbn_vib_G#2_v1_1.wav)", Samulis (374043); "Tenor Trombone - vibrato sustain - D4 (tenortbn_vib_D3_v1_1.wav)", Samulis (374039); "Tenor Trombone - sustain - E#3 (tenortbn_sus_F2_v2_1.wav)", Samulis (374022); metais de orquestra, notas longas: trompa em lá, trombone em sol, trombone em ré (oitava acima) e trombone em fá grave; trombeta de anjo, corneta de guerra; não usar take: escolher pelo offset
  | 'breath-dying' // "Dragons Dying Breath", MickBoere (276577); voz humana virada estertor de monstro: puxa o ar até 1,1 s e solta um ronco com chiado até 4,7 s
  | 'breath-mask' // 5 trechos a cada 2,5 s: "Mask Breathing Sound", Kodack (256519); respiração em máscara de gás: puxa 1,2 s e solta 1 s
  | 'brook' // laço: "Creek 01 (loop).MP3", VKProduktion (215709); riacho cantando entre pedras, claro e perto
  | 'bubbles' // laço: "c02 bubbles edit.wav", jasonmchl (55246); gelo seco borbulhando numa fonte
  | 'card-fan' // 2 trechos a cada 1,5 s: "Riffle Card Shuffle", Kodack (256508); baralho aberto em leque: varetas do leque de dama abrindo
  | 'cat-growl' // "catHowlingAndGrowls.wav", Zabuhailo (146966)
  | 'cat-hiss' // 2 trechos a cada 1,5 s: "catHisses.wav", Zabuhailo (146960); "catAttack.wav", Zabuhailo (146972); o segundo é o bufo com a patada
  | 'cat-meow' // 4 trechos a cada 1,18 s: "meow1.wav", freemaster2 (66510); "cat meow", tuberatanka (110011); "catmeow1", Yoyodaman234 (156643); "meow_cat.wav", sagetyrtle (97892); miado de gata que chama; o quarto é de gata velha, rouco
  | 'cat-purr' // laço: "MunroPurr.flac", rossgk (33561); ronronar de perto
  | 'cat-yowl' // 3 trechos a cada 2,5 s: "Cats Fighting Amplified", Rudmer_Rotteveel (316915); miado de briga; mais grave (x0,5), rugido de gato-monstro
  | 'chain-drop' // 2 trechos a cada 1,2 s: "Steel - Chain drop", ldezem (386213); "Wood_Metal_Chain_Smash_Hall.aif", RutgerMuller (104003); corrente largada no chão; o segundo com a tábua, num porão
  | 'chain-rattle' // 5 trechos a cada 1,1 s: "metal on concrete", zaneclampett (263619); corrente mexida no concreto
  | 'chant-monk' // laço: "Chanting", Penumbradubstep (139666); sutra murmurado
  | 'chant-priests' // 2 trechos a cada 5,6 s: "Chanting_01.aif", carroll27 (151924); canto de igreja a poucas vozes; mais grave (x0,7) e abafado, reza de sacerdotes ao longe
  | 'chew-wet' // "Eating, crunching", mrmunk (337731); mastigar úmido com estalo de osso; tocar por trechos (offset)
  | 'choir-ah' // "AHHHH", random_intruder (392172); coro angelical em aah: entra em 0,2 s, firme até 4 s, cauda no fim
  | 'choir-chord' // "Choir of Voices - Single Chord", bone666138 (274121); coro feminino a três vozes, um acorde só; firme de 0,3 a 2,6 s
  | 'choir-uh' // laço: "Uuuhh", maurolupo (211629); vozes de boca quase fechada (uuh), macias
  | 'cicada-dusk' // laço: "セミ_semi@遊行寺2012.wav", mekayama (165564); cigarras de um templo japonês, em ondas: fim de tarde de verão
  | 'clock-strike' // 5 trechos a cada 0,9 s: "Old Scots Clock - Ring the Hour - Five O'clock.wav", fauxpress (42136); sino pequeno de relógio de caixa
  | 'clock-tick' // 8 trechos a cada 0,35 s: "5_gustav_becker_westminster_ticking.wav", claudius9uk (96718); tique de relógio de parede; mais grave, escapamento grande
  | 'cloth-flap' // 5 trechos a cada 0,8 s: "flapping cloth.wav", memuse (280205); pano batendo no vento; mais grave, asa de couro
  | 'cloth-rip' // 3 trechos a cada 1,5 s: "Fabric Rip.wav", fotoshop (93346); "RippingCloth1.wav", FrogPrince79 (172625); "RippingCloth2.wav", FrogPrince79 (172624); pano rasgado com força: kimono, vela, bandeira
  | 'cloth-whip' // 2 trechos a cada 0,85 s: "Bird Flap B 05.wav", Adam_N (330967); "Bird Flap B 04.wav", Adam_N (330963); pano que estala e se recolhe: manga, tenugui, leque grande
  | 'club-slam' // 3 trechos a cada 2 s: "Metal Boom", Johnnyfarmer (209772); "VSH-06-fist-slam-concrete wall-dry.wav", newagesoup (369079); "Dull Decompression Punch Impact Explodes 96kHz", qubodup (71274); "wood breaking.aiff", SoundCollectah (109359); "Explosion and Rubble/Debris", CkSned (132929); "VSH-02-fist-slam-concrete wall-long.wav", newagesoup (369075); "Crack_of_branch_2.wav", Adam_N (144945); clava de ferro esmagando rocha: portão de ferro bem grave, soco em concreto, estalo e entulho; sem nota que fique soando
  | 'coins' // 6 trechos a cada 0,85 s: "coindrop.wav", sagetyrtle (37225)
  | 'conch' // "F Horn - sustain - D3 (MOHorn_sus_D2_v4_1.wav)", Samulis (373269); trompa de orquestra abafada: faz de concha-trompete (atecocolli); mais grave, longe
  | 'cow-moo' // 3 trechos a cada 2 s: "Cow moos", josephsardin (177253); vaca mugindo no pasto
  | 'cricket-lone' // laço: "CricketFallEveningNov2011.wav", kvgarlic (134772); um grilo só, trilando de segundo em segundo: noite de outono
  | 'crickets' // laço: "crickets", FreethinkerAnon (129678); grilos à noite
  | 'crow' // 3 trechos a cada 1,2 s: "crow1.wav", davidworksonline (54973); "Chuckling crows.wav", a1234 (26958)
  | 'crush-boom' // * "dumpster 1", Logicogonist (812069); o oco grave de uma caçamba vazia
  | 'crush-car' // "Car body crushed by machine", craigsmith (675480); a chapa amassa a partir de 0,15 s
  | 'crystal' // 3 trechos a cada 1,45 s: "Glass Clinking.aif", esperri (119133); "Wine glass clink deeper.wav", lmr9 (178178); toque de taças de cristal: vidro fino, furin, joia
  | 'cuckoo-plaintive' // "Plaintive cuckoo Cacamantis merulinus.mp3", lomboy (152325); cuco-plangente (Cacomantis merulinus), que acelera e sobe: faz de hototogisu
  | 'deep-water' // laço: "Mysterious rumbling with water.MP3", SoundsForHim (395652); ronco com água por cima; abafado, mar fundo
  | 'dog-bark' // 3 trechos a cada 0,8 s: "Dog Barks then whines", Jace (155311); "Supermarket Dog.flac", qubodup (183992); "whimpering and barking.mp3", moffet (72579); latidos de cachorro de vila; longe, com muffle
  | 'dog-growl' // 2 trechos a cada 1,65 s: "growl.wav", wingz (13789); "Chihuahuas Fight/Growl", Mewsel (208032); rosnado de cachorro pequeno; x1,15, raposa acuada
  | 'dog-pant' // 4 trechos a cada 0,32 s: "Dog Retreiver fast panting play grunt 15.wav", AGFX (221496); um arfar por trecho
  | 'doom' // "Muffled Distant Explosion", NenadSimic (149966); tambor de tronco com eco: baque grave de trovão ou de tambor grande
  | 'drip' // 4 trechos a cada 0,3 s: "Drip_001.wav", jamesabels (166952); "Goccia_02.wav", melarancida (47385); "Drip_003", jamesabels (166950); "Multiple_Drips_004.wav", jamesabels (166959); gota caindo na água
  | 'drip-water' // 7 trechos a cada 0,4 s: "Water_drop_4.wav", Adam_N (166318); "Water_drop_7.wav", Adam_N (166319); "Water_drop_6.wav", Adam_N (166320); "Water_drop_5.wav", Adam_N (166321); "Water_drop_8.wav", Adam_N (166322); "Water_drop_9.wav", Adam_N (166325); "Water_drop_3.wav", Adam_N (166315); gota única em água parada; mais grave, gota de sangue ou de gruta
  | 'drone-low' // laço: "Didg Drone 2.wav", dylanbigdaddy (275285); didjeridu: bordão grave e firme
  | 'engine-idle' // laço: "Bus Motor/Engine Sound Loop", qubodup (54909); motor de ônibus parado; mais agudo (x1,35), gerador a diesel
  | 'fire' // laço: "Fire Burning Loop", midimagician (249418)
  | 'fire-big' // laço: "Bonfire Flames", Electroviolence (234548); fogueira grande de perto, grave
  | 'fire-burst' // "fire-whoosh.wav", hnhnh (244926); fogo que irrompe em 0,2 s e ruge 3 s
  | 'fire-ignite' // "fire_explosion.wav", ReadeOnly (186932); bola de fogo: cresce 0,6 s e estoura
  | 'fire-roar' // "flamewind.wav", scarbelly25 (33943); fogo que irrompe em 0,3 s e ruge 5 s
  | 'fire-whoosh' // 3 trechos a cada 1 s: "Waving Torch.wav", spookymodem (249809); tocha brandida: a labareda passando
  | 'flamethrower' // * "Blast + Flamethrower cooldown", Breviceps (447941); estouro em 50 ms, jato de ~1 s, cauda até 1,8 s
  | 'flies' // laço: "Flies_Fighting.wav", Department64 (103048); moscas rente ao chão
  | 'flute-bamboo' // "bamboo flute", iluppai (148845); flauta de bambu, uma frase lenta de 8,5 s
  | 'foghorn' // "foghorn.wav", tec studios (99630); buzina de nevoeiro, 4 s firme e a cauda; mais grave (x0,4 a 0,6), chamado de coisa colossal
  | 'fox-bark' // 3 trechos a cada 0,36 s: "LBS_FX DOG Small Alert Bark001.wav", LittleBigSounds (163459); "Barking 1.wav", Mrthenoronha (420450); latido de cachorro pequeno mais agudo: o latido curto e rouco da raposa
  | 'fox-yelp' // 4 trechos a cada 0,62 s: "Dog Whine 3.wav", esperri (118968); "Dog Whine 5.wav", esperri (118970); "Dog Whine 1.wav", esperri (118966); ganido de cachorro mais agudo: raposa ferida ou assustada
  | 'frog' // 5 trechos a cada 0,42 s: "kc_animal_frog-lakeside-penticton-2013.wav", kayceemixer (251495); coaxo curto de um sapo só
  | 'gasp-woman' // 4 trechos a cada 0,7 s: "surprised gasps.wav", Reitanna (232472); susto: ar puxado, curto
  | 'gate-creak' // "Squeaking Metal Closet Door in Basement 1.aif", RutgerMuller (104367); porta de ferro rangendo ao abrir, mais grave: portão pesado; 6,5 s
  | 'gate-iron' // "Gate-Heavy-OpenClose-WAV.wav", Omnisis (336888); portão pesado de ferro: range até 5,3 s e bate
  | 'gate-slam' // "Metal Door Slam_SoundSmith.wav", Lunardrive (48980); porta de ferro batendo, mais grave
  | 'gear-whirr' // laço: "Hand-crank Generator (slow)", epichero (155390); manivela de gerador: engrenagens girando, zunido firme
  | 'gears' // laço: "Motor_Old.wav", Konamiuss (28008); trem de engrenagens batendo, uns doze dentes por segundo; mais grave, máquina grande
  | 'geese-far' // "cibolo_geese09.wav", wjoojoo (204337); gansos grasnando; com muffle e wet, o bando que passa alto
  | 'geta' // 3 trechos a cada 0,42 s: "Clatter wood_03.wav", Adam_N (349264); "Footsteps_Stone_2.wav", KieranKeegan (422756); "Footsteps_Stone_4.wav", KieranKeegan (422762); madeira e passo na pedra: o corpo do tamanco; o timbre oco vem do wood-block por cima
  | 'ghost-flame' // laço: "stove.wav", Cambra (102709); chama de gás, sem estalo: fogo-fátuo (onibi, kitsunebi); mais grave (x0,6) e abafada
  | 'giggle-woman' // 4 trechos a cada 0,85 s: "small chuckle.wav", Reitanna (234950); "giggle4.wav", Reitanna (235165); "giggle3.wav", Reitanna (235166); "giggle.wav", Reitanna (235168); risinho abafado de moça, curto
  | 'glass-sing' // laço: "singingGlass_mono.wav", Zabuhailo (145513); borda de taça esfregada: zumbido de vidro que ondula, sem ataque
  | 'groan' // "Metallic Groan", hinchinbrook (496836)
  | 'groan-man' // 2 trechos a cada 1,8 s: "Groan_male.wav", Adam_N (166124); gemido fraco de homem doente
  | 'growl-drake' // 3 trechos a cada 2,7 s: "Growling Beast", pnthr (341178); "Dino Hiss Dragon Roar", syrvive (320345); ronco de cachorro enorme bem mais grave: peito de dragão, sem altura definida
  | 'growl-hollow' // 4 trechos a cada 2,65 s: "dragonroar.wav", juryduty (185069); rosnado dentro de um tubo de papelão: oco, sem garganta
  | 'growl-lion' // 2 trechos a cada 2,2 s: "lion_growls.wav", stratcat322 (270383); rosnado de leão, que faz de tigre
  | 'growl-voice' // "Slowmo Voice Growl.wav", Stereo Surgeon (261336); fala desacelerada até virar rosnado, sem palavra que se entenda
  | 'growl-wet' // "Foulreptiliangirth.aif", SARGENT_SOUND (253945); porta hidráulica, papel molhado e garganta: ronco úmido de réptil enorme
  | 'grunt-man' // 5 trechos a cada 0,65 s: "Injured Grunts", trettfilms (128227); gemido curto de quem leva o golpe
  | 'gull' // 3 trechos a cada 1,3 s: "sea gulls.wav", Snapper4298 (166703); gaivotas em Whitby
  | 'gull-cry' // 3 trechos a cada 1,65 s: "sea gulls.wav", Snapper4298 (166703); "110728_01 (10) seagull.wav", toiletrolltube (174896); "110728_01 (8) seagull.wav", toiletrolltube (174894); gaivota; tem mar e vento por baixo, tocar baixo e longe
  | 'gulp' // 6 trechos a cada 0,46 s: "clean wet gulps.wav", Wizage (418853); goles molhados de quem bebe
  | 'gun-cannon' // 5 trechos a cada 0,32 s: "m242_chain_gun_slow_burst_2.flac", qubodup (67580); tiro único de canhão automático; mais grave, fuzil de mecha
  | 'gun-far' // "Air Defense Artillery Avenger Training .50cal (tH4YBTw8vk8).flac", qubodup (160355); rajadas de .50 ao ar livre, para o tiroteio ao longe
  | 'gun-revolver' // 4 trechos a cada 1 s: "44_black_powder.wav", Jon285 (34708); revólver de pólvora negra da Guerra Civil; longe, com muffle e wet
  | 'gurgle' // 4 trechos a cada 2,2 s: "Hydrophone drain sink metal kitchen suck.wav", JavierZumer (422655); "Drain glug.wav", majorasflask (137028); ralo sorvendo água, com hidrofone; mais grave, poço ou garganta
  | 'gust' // "Wind2.mp3", vandale (379468); rajada que bate e passa
  | 'hawk-cry' // 4 trechos a cada 0,7 s: "Hawk,Cry,Bird,Ext.wav", Framing_Noise (319619); gavião; mais grave (x0,4 a 0,6), rapina enorme
  | 'heli' // laço: "UH-60 Black Hawk Helicopter Hover Loop 1", qubodup (854493)
  | 'hens' // "Chickens.wav", esperri (118960); galinhas cacarejando baixo
  | 'hiss-snake' // 4 trechos a cada 1,4 s: "Hiss.flac", qubodup (160350); sibilo de boca, que faz de serpente; o último é curto
  | 'hit-crash' // "Large hard metal crash; optical", craigsmith (675462)
  | 'hit-tank' // três batidas a cada 0,7 s: "Debris Falling on Tank 1", Richard27 (530209)
  | 'hit-thud' // "Heavy Metal Thud on Ground", 7of9Designs (640204)
  | 'hoof' // 8 trechos a cada 0,32 s: "Horse walk with shoes", saeho90 (345656); casco ferrado batendo na pedra, um passo por trecho
  | 'hooves-shake' // 2 trechos a cada 0,9 s: "chajchas.wav", MarleneAyni (89606); "chajchas2.wav", MarleneAyni (89607); chajchas, chocalho andino de cascos de cabra; mais grave (x0,4), ossos soltos batendo
  | 'horse-whinny' // "Horse", madklown (184503); relincho curto
  | 'howl-wolf' // 4 trechos a cada 2,7 s: "dog howling.wav", simcotter (115357); uivo de husky, longe com muffle e wet
  | 'hum-woman' // 2 trechos a cada 5 s: "woman humming", PSsoundproject (183565); duas frases de boca fechada; mais grave e abafada, acalanto
  | 'ice-crack' // 5 trechos a cada 1,1 s: "Ice Crack 1", j_p_higgins (262635); "Ice cracking", timbreknight (342546); "ice2.wav", jwb4 (135445); "Ice Crack 8.wav", ecfike (177214); gelo fino estalando; o quinto é uma rachadura que corre; mais grave (x0,5), gelo de rio
  | 'ice-lake' // 6 trechos a cada 1,5 s: "ice1.wav", jwb4 (135446); "Ice Crack 8.wav", ecfike (177214); poça congelada partindo sob o pé, trechos longos; mais grave (x0,4), o gelo de um lago
  | 'ice-shatter' // 3 trechos a cada 0,95 s: "sharp smashing ice.wav", cognito perceptu (267573); "Break something (ice/glass/...)", Aurelon (422633); placa de gelo espatifada no chão
  | 'ice-strings' // 4 trechos a cada 3,8 s: "ice door_.aif", batchku (10345); "ice door 2.aif", batchku (10344); "ghost bottle hospital bed.aif", batchku (10342); "fingernails won't save you 2.aif", batchku (10360); gelo seco nas cordas de um piano: guincho e gemido de metal; mais grave, porta de pedra, gelo que canta, coisa de fora do mundo
  | 'insects-field' // laço: "Insects 2.wav", Adam_N (164490); insetos no mato de dia, agudos
  | 'iron-lid' // 4 trechos a cada 1,1 s: "lid02.wav", Necrosensual (33919); "lid05.wav", Necrosensual (33922); "pot1.wav", Necrosensual (33931); "pot3.wav", Necrosensual (33933); tampa e panela de ferro batidas: chaleira; os dois primeiros soam, os outros são secos
  | 'jaw-close' // * "single big impact, industrial press", vestibule-door (668993); o golpe cai em 0,3 s
  | 'key-wind' // "Clock Wind.wav", adeluc4 (125320); corda sendo dada com a chave
  | 'koto' // 3 trechos a cada 2,45 s: "Clean_G_str_pick.wav", SpeedY (8402); "Clean_E1st_5th.wav", SpeedY (8391); "Clean_D_str_pluck.wav", SpeedY (8389); violão de náilon: sol3, lá4 e ré3; palheta, faz de koto ou biwa
  | 'laser-charge' // "Laser Charge Up (Stronger)", magnuswaker (592573)
  | 'laser-shot' // "Ion Cannon", qubodup (814049)
  | 'laugh-deep' // 2 trechos a cada 3,6 s: "kazulaugh.wav", Noscainum (127032); "monster-laugh", newagesoup (337164); gargalhada de homem, mais grave; o segundo é rouco e lento; x0,75, a de um gigante
  | 'laugh-evil' // "Woman Yandere Laugh", MadamVicious (218188); gargalhada de mulher que sobe e desce; mais grave (x0,8), de senhora
  | 'laugh-woman' // 3 trechos a cada 1,55 s: "sneakylaugh.wav", Reitanna (232467); "laugh2.wav", Reitanna (235104); riso claro e contido
  | 'leaves' // 4 trechos a cada 1,35 s: "leafpilehit.wav", j1987 (106130); "So de les plantes en moviment", Insestanyricarda (208862); "forestwalk.wav", j1987 (106115); "leaves crunching_1-2.aif", thesecretmachine (62305); folhagem mexida: folhas secas, planta esbarrada, serapilheira pisada
  | 'mech-step-1' // * "mech_step_001", pgi (211957)
  | 'mech-step-2' // * "mech_step_002", pgi (213041); zumbe depois de 0,5 s
  | 'metal-drops' // doze quedas a cada 0,7 s: "Toolbox_Metal_Drop", Nox_Sound (556648); "Dropping Metal on Concrete" (383458)
  | 'moan-dead' // 3 trechos a cada 3,2 s: "SZ_Zombies_01.wav", PaulMorek (196721); "SZ_Zombies_05.wav", PaulMorek (196723); "SZ_Zombies_04.wav", PaulMorek (196718); gemido rouco de morto-vivo, voz de homem
  | 'monkey-howl' // "Howler Monkeys - short clip.wav", sethlind (332724); bugios roncando na mata: bramido rouco e longo
  | 'monkey-screech' // 3 trechos a cada 0,75 s: "monkey scream.wav", saraonsins (219816); guincho de macaco imitado por uma moça
  | 'mud-bubbles' // laço: "Bubbling Mud with Steam", ProductionNow (352904); lama fervente de Yellowstone cuspindo bolhas, com vapor; mais grave (x0,5), lava
  | 'ocarina' // "Ocarina (C).wav", alegemaate (320849); ocarina, um dó; com rate deslizando, apito de vento (Ehécatl)
  | 'organ-pipe' // "Pipe Organ C3 note", jebb (205570); órgão de tubos, um lá de 4 pés (261 Hz) firme até 6 s; acordes por rate (1; 1,26; 1,5; 0,5)
  | 'organ-play' // laço: "Orgelmusic_j008b.wav", j008b (84572); improviso de órgão de igreja
  | 'owl-hoot' // 4 trechos a cada 1,6 s: "01-ChouetteCosto-19_08_13.WAV", DandyManchot (203520); coruja-do-mato, um pio longo por trecho: faz de fukurō
  | 'paper' // 4 trechos a cada 0,75 s: "paper crush short 1.wav", gynation (82372); "paper crush slow.wav", gynation (82376); "paper_crumpling.wav", vibe_crc (59878); "paper crush short 2.wav", gynation (82373); papel amassado ou batido: ofuda, shōji, lanterna
  | 'paper-tear' // 3 trechos a cada 0,8 s: "paper tear.wav", Jonnyhoff91 (187266); "rustle.paper_Tear_6.aif", batchku (10425); papel que rasga
  | 'plunge' // "Bathtub Submerge.wav", Glitchedtones (322391); coisa grande afundando na água, grave
  | 'pour' // "pour into glass.wav", gloriaeffect (108429); líquido servido num copo: saquê na cuia
  | 'pour-basin' // 3 trechos a cada 2,4 s: "Big Liquid Gurgle Pour Splash FF202.aif", martinimeniscus (162888); "Big Liquid Gurgle Pour Splash FF208.aif", martinimeniscus (162892); água vertida de jarro noutra água, com gorgolejo: concha, cabelo lavado
  | 'power-down' // "Machine Shutdown", Qvantor (886830)
  | 'radio-buzz' // 2 trechos a cada 1,65 s: "mobileinterferrence.flac", Streety (26348); "Cell Phone Interference Noise 2.wav", RutgerMuller (50700); interferência de celular no alto-falante: rádio com defeito, sem voz
  | 'rain-heavy' // laço: "rain_session_13sec_2007.wav", vibe_crc (50058)
  | 'ratchet' // 8 trechos a cada 0,5 s: "Ratchet1.wav", orestes910 (108849); catraca: três ou quatro dentes por trecho
  | 'raven' // 2 trechos a cada 0,9 s: "Raven.mp3", Bidone (66763); corvo-comum (Corvus corax), grasnado grosso
  | 'ravens-many' // laço: "Raven many.mp3", Bidone (69575); bando de corvos na carniça; fundo baixo
  | 'river' // laço: "RIVER_RAPIDS_AMBIENCE_01.wav", justingregoire (205177); corredeira larga e rasa, grave
  | 'roar-airy' // "Dino Hiss Dragon Roar", syrvive (320345); urro com muito sopro; entra em 0,05 s
  | 'roar-bear' // "Roar.wav", waxsocks (410343); voz humana processada em urro de urso, sem agudo; mais grave, feiticeiro virado dragão
  | 'roar-dragon' // "Dragon Roar", qubodup (442964)
  | 'roar-drake' // 3 trechos a cada 3,2 s: "Dino Hiss Dragon Roar", syrvive (320345); "Growling Beast", pnthr (341178); "fire-whoosh.wav", hnhnh (244926); rugido de dragão: fera com ar, ronco sem altura por baixo e sopro de fogo por cima; nada de bicho que se reconheça (com grito de porco, soava a porco)
  | 'roar-hiss' // 2 trechos a cada 1,1 s: "Dino Hiss Dragon Roar", syrvive (320345); bufo de fera, só ar
  | 'roar-man' // 2 trechos a cada 3,1 s: "Scream_ooa-1.aif", RutgerMuller (104038); "Scream_aaa-1.aif", RutgerMuller (104033); berro de homem com a voz rasgada, mais grave: urro de oni
  | 'roar-robot' // "Robotic Monster Roar", ItsThatRoboGuy (528772)
  | 'robot-steps' // * "Heavy Robot Footsteps", Artem_Zaitsev (837389); onze pisadas isoladas por silêncio
  | 'roof-smash' // "glass2.wav", drewkelly (172000); caneca no asfalto: telha ou cerâmica quebrando
  | 'rooster' // 2 trechos a cada 2 s: "Rooster crow", jsbarrett (200339); "Rooster crows", jsbarrett (200334); galo cantando, um canto por trecho
  | 'scales' // 3 trechos a cada 2,6 s: "Big Zipper", secretmojo (223801); "Zipper Unzip 3 (Slow) .wav", RutgerMuller (51176); "Wood_Scraping_Close_1.aif", RutgerMuller (104008); unha raspando lona e zíper lento, mais graves: escama arrastando na areia ou na pedra
  | 'scream-woman' // 3 trechos a cada 1,55 s: "pandoramachineannalisaloefflerscreams_03.flac", pushkin (241591); "Jeanette - Scream 2.wav", Vampirella17 (82418); "Woman scream.wav", Vidrik (384213); gritos; o segundo cai no fim
  | 'sea-cave' // laço: "Sea waves in a cave", Eelke (279047); onda entrando e saindo de uma gruta: rio subterrâneo, água presa
  | 'sea-rocks' // laço: "waves_on_the shore.WAV", ivolipa (317658); mar em costa de pedra
  | 'sea-waves' // laço: "Sea-waves medium 01-090714.wav", ra_gun (77467); ondas médias em praia aberta
  | 'shamisen' // 6 trechos a cada 1,4 s: "1.aif", heiskr (81471); "3.aif", heiskr (81476); "4.aif", heiskr (81477); "7.aif", heiskr (81480); "8.aif", heiskr (81481); "10.aif", heiskr (81472); ukulele: dó4, ré4, ré#4, fá#4, sol4 e lá4, para melodia por offset e rate; com o estalo do bachi por cima, shamisen
  | 'shells' // 5 trechos a cada 1,7 s: "Shotgun Firing with Casings", ShawnyBoy (164937); cápsula de fuzil quicando no piso
  | 'shout-man' // 2 trechos a cada 1,1 s: "Vocal Man Hit 'Ohhh'.aif", RutgerMuller (50924); "Scream1_Short.aif", RutgerMuller (104028); o primeiro é um grito curto; o segundo, um berro
  | 'sigh-woman' // 4 trechos a cada 1,15 s: "Sigh_2_Femal", Drkvixn91 (318082); "Sigh_4_Female", Drkvixn91 (318085); "Sigh_1_Female", Drkvixn91 (318084); "sigh.mp3", lazemaze (277043); suspiro soprado, sem voz
  | 'silk' // 4 trechos a cada 0,8 s: "PageRustle", Tomoyo Ichijouji (211246); "8.wav", adcbicycle (13849); tecido duro e fino se arrastando; mais grave (x0,7), seda pesada de várias camadas
  | 'siren' // laço: "air_raid.R", torn.rugged.audio.35 (45933); um lamento de 5,2 s
  | 'snarl-dog' // 4 trechos a cada 1,05 s: "Dog snarl.mp3", strongbot (341090); "Dog eating a bone and growling", poorenglishjuggler (158620); cão disputando osso; mais grave, lobo na carniça
  | 'snore' // 4 trechos a cada 1,8 s: "sleeping snoring breathing", ondondvo (195794); ronco de homem dormindo, uma inspiração por trecho; x0,6, o de um gigante
  | 'snort-pig' // "Pig - Snort 1 - 96kHz.wav", JarredGibb (233147); bufo de porco; mais grave, javali
  | 'snow-fall' // 2 trechos a cada 1,6 s: "pulsa i djupsnö 1.wav", Ryding (94370); monte de neve que escorrega e cai fofo
  | 'sparrow' // 2 trechos a cada 1,25 s: "pardal V A.wav", Baldirideltasona (341899); pardal
  | 'spider-tap' // 10 trechos a cada 0,3 s: "3.wav", adcbicycle (13955); "15.wav", adcbicycle (13967); "26.wav", adcbicycle (13978); "29.wav", adcbicycle (13981); "32.wav", adcbicycle (13984); "34.wav", adcbicycle (13986); "38.wav", adcbicycle (13990); "41.wav", adcbicycle (13993); "12.wav", adcbicycle (14065); "29.wav", adcbicycle (14082); batida curta e seca: pata de aranha na pedra ou no tronco; mais grave, a pata grande
  | 'splash' // "Big Water Splash", qubodup (442773)
  | 'splash-small' // 6 trechos a cada 0,8 s: "Water splash 4.wav", Adam_N (164591); "Water splash 2.wav", Adam_N (164593); "Water splash 1.wav", Adam_N (164594); "Water splash 6.wav", Adam_N (164595); "Water splash 5.wav", Adam_N (164596); "Water splash 3.wav", Adam_N (164592); pedra jogada n'água: respingo curto com o bloop
  | 'splat' // 4 trechos a cada 0,65 s: "splat.ogg", gprosser (360942); "splat2.ogg", gprosser (361030); "splatter.wav", MattLeschuck (402402); "Squelch_4.wav", Adam_N (148972); baque molhado: carne, sangue ou polpa batendo
  | 'squelch' // 6 trechos a cada 0,8 s: "Soapy Hands", LampEight (178021); "Eat_Slime_01.wav", niittymaa (365844); sabão nas mãos e comida viscosa: víscera remexida, passo em lodo
  | 'steam' // "Large burst of steam", craigsmith (675574)
  | 'steam-engine' // laço: "Jacobite Steam Train.wav", BenNevis (203175); locomotiva em marcha, chaminé bufando uma vez a cada 0,6 s
  | 'steam-leak' // laço: "MrM_Gas_Steam_Escape.wav", mrmccormack (182359); jato de gás firme, sem começo nem fim
  | 'steam-puff' // 3 trechos a cada 0,95 s: "steam_burst.wav", pengo_au (90143); "Ja Loco 03.mp3", mrtimmydee (125841); "Ja Loco 02.mp3", mrtimmydee (125840); baforada curta de pistão ou válvula
  | 'steam-whistle' // "Steam Whistle.mp3", Bidone (71778); apito de locomotiva
  | 'step-dirt' // 6 trechos a cada 0,55 s: "Footsteps_6_Dirt_shoe.wav", monte32 (353799); passo em terra seca e cascalho; mais grave, pata de bicho grande
  | 'step-snow' // 6 trechos a cada 0,48 s: "Foley Snow Footsteps .wav", jamesrodavidson (187381); farinha de milho pisada: neve seca rangendo
  | 'step-stone' // 5 trechos a cada 0,36 s: "Running", WarcakeStudios (173596); "Footsteps_Stone_2.wav", KieranKeegan (422756); passo em pedra molhada
  | 'step-stone-dry' // 4 trechos a cada 0,25 s: "Footsteps_Stone_2.wav", KieranKeegan (422756); "Footsteps_Stone_4.wav", KieranKeegan (422762); sola seca na pedra; mais grave, casco ou garra em laje
  | 'step-wet' // 6 trechos a cada 0,45 s: "footstepswetgrass.WAV", stomachache (48248); passo em terra ou relva encharcada
  | 'step-wood' // 6 trechos a cada 0,5 s: "Footsteps on Wood", gmarchisio (168258); sapato na tábua: passo em varanda ou ponte de madeira
  | 'stone-break' // 3 trechos a cada 1,3 s: "VSH-06-fist-slam-concrete wall-dry.wav", newagesoup (369079); "wood breaking.aiff", SoundCollectah (109359); "Dull Decompression Punch Impact Explodes 96kHz", qubodup (71274); "Explosion and Rubble/Debris", CkSned (132929); "VSH-02-fist-slam-concrete wall-long.wav", newagesoup (369075); "Crack_of_branch_2.wav", Adam_N (144945); soco em parede de concreto, galho grosso e entulho de tijolo somados: pedra que racha, sem vidro
  | 'stone-grind' // 2 trechos a cada 5,2 s: "Steel_Disk_Scraping_Concrete_2.wav", mickyman5000 (340608); "Wooden chair, slide scrape on wood floor.wav", SpliceSound (188204); disco raspado no concreto e cadeira arrastada, mais graves: laje ou porta de pedra se arrastando
  | 'stones-clatter' // "Rocks in a bucket.wav", Hortilux (204110); pedras sacudidas num balde: pedra solta rolando; mais grave, bloco
  | 'stream' // laço: "Babbling Brook.WAV", believesas (187293); riacho raso entre pedras
  | 'street-crowd' // laço: "Mensen op de achtergrond.001.wav", kupper (23640); gente conversando ao fundo numa rua holandesa, sem palavra que se entenda; abafe em 1500 Hz
  | 'street-vendor' // 2 trechos a cada 2,5 s: "foodmarket_1.aif", Heigh-hoo (13647); peixeiro apregoando num mercado de Quioto
  | 'strings-eerie' // laço: "no escape.aif", batchku (10338); gelo seco nas cordas de um piano, contínuo e agudo; abafado e mais grave, zumbido de coisa de fora do mundo
  | 'strings-rise' // 2 trechos a cada 3,9 s: "4th dimension banshee death.aif", batchku (10347); "ice door reversed.aif", batchku (10343); o mesmo de trás para a frente: cresce e corta em 2,8 e 3,8 s
  | 'suzu' // 3 trechos a cada 1,3 s: "Jingle-Bell3.wav", romulofs (127551); "tiny bell2.wav", Reitanna (323729); guizos sacudidos: suzu
  | 'swamp-night' // laço: "alabamaFrogs.wav", sbarncar (121556); sapos e grilos de pântano no Alabama, à noite
  | 'swoosh' // 2 trechos a cada 0,45 s: "Swosh Sword Swing", qubodup (59992); "Swoosh 15 Windy", qubodup (60002); vara de bambu cortando o ar
  | 'taiko' // 4 trechos a cada 1,7 s: "timp71_G_p5.flac", spt3125 (24840); tímpano batido no centro da pele, mais lento: taiko grande; x1,3 vira o tambor de mão
  | 'throat-song' // laço: "mongo chant.wav", tc630 (349490); canto gutural mongol, bordão grave com harmônicos
  | 'thruster' // laço: "F-35C Liftoff and Fly-by", qubodup (162408); jato na decolagem; mais grave, propulsor de foguete
  | 'thud' // 3 trechos a cada 0,85 s: "CardboardBoxes_04.wav", JoeNovice (215472); "Desk Thud.wav", JWMalahy (146977); "box crash.mp3", animationIsaac (149899); corpo ou caixa pesada caindo
  | 'thunder-crack' // 2 trechos a cada 6,3 s: "big_lightning_with_dc_spike_reverse.wav", Ionizing (22033); "th_loud.wav", Pingel (2689); raio que cai ao lado: estala de uma vez, com agudo até 14 kHz, e rola
  | 'thunder-hit' // 2 trechos a cada 3,2 s: "Lightning_direct_hit-Rowy101.wav", Rowy101 (186907); "th_loud.wav", Pingel (2689); raio que cai ao lado: o segundo estala seco e rola; o primeiro é uma pancada só, com a chuva
  | 'thunder-roll' // "thunder5.wav", nednednerb (38248); trovão longe, rolando
  | 'train-pass' // "Train Pass By.wav", DjangoAltona (103025); trem passando: chega até 3 s, passa até 8 e vai embora
  | 'truck-brake' // "Truck Brakes", bretbernhoft (131171); freio a ar de caminhão rangendo até parar
  | 'turbine' // laço: "Idle F-22 Jet Plane", qubodup (187734)
  | 'wade' // 3 trechos a cada 1,1 s: "splash loop.wav", Northern Rebel (54959); corpo se mexendo em água rasa (cachorro no lago)
  | 'waterfall' // laço: "Waterfall 01 (loop).MP3", VKProduktion (215712); queda d'água larga, de perto; abafada, a mesma ao longe
  | 'wave-break' // 3 trechos a cada 3 s: "Cley_beach_waves_160124_0096S12.wav", norfolksoundman9 (333923); "waves_on_the shore.WAV", ivolipa (317658); uma onda que quebra na pedra e recua: cresce até 0,6 s
  | 'waves-lap' // laço: "060516 lake biwa.mp3", pflanigan (390287); marola do lago Biwa na praia: maré calma de mar interior
  | 'waves-surf' // laço: "Sea-waves medium 01-090714.wav", ra_gun (77467); arrebentação pequena, contínua: mar agitado; x0,7, tempestade
  | 'web-snap' // 2 trechos a cada 0,75 s: "guitar-twang-muted-a.wav", JoostDev (340293); "snapping ruler vibration.aif", payattention (82801); corda puxada além da conta e régua vibrando: fio de teia que estala; o segundo é grave
  | 'web-stretch' // 2 trechos a cada 1,05 s: "Rubber squeeze 8.wav", Adam_N (330247); "ripping scotchtape_1-2.aif", acrober (86148); elástico torcido e fita descolando: fio de seda esticando e soltando
  | 'wet-cloth' // 4 trechos a cada 1,75 s: "tissue-in-bucket-02.aif", toefur (280244); "tissue-in-bucket-01.aif", toefur (280243); pano mergulhado e torcido num balde: cabelo e tecido encharcados
  | 'whistle-thrush' // 2 trechos a cada 1,8 s: "Flute - non-vibrato sustain - C7 (LDFlute_susNV_C6_v1_1.wav)", Samulis (373276); flauta sem vibrato numa nota só (dó7): o assobio longo e triste do tora-tsugumi; entra com attack de 0,2
  | 'wind-gust' // 4 trechos a cada 2,5 s: "Window Whoosh", junkfood2121 (204347); rajada que cresce e passa
  | 'wind-high' // laço: "Jet Plane Wind Noise Loop of a KC-135 Stratotanker 3.flac", qubodup (162415); vento forte e contínuo nas alturas
  | 'wind-howl' // laço: "whislingwind.WAV", stomachache (45642); assobia
  | 'wind-ruin' // laço: "ruin wind.wav", Zixem (69509); vento firme entre ruínas
  | 'wind-snow' // laço: "Wind_Arctic_Storm_Breeze-004.wav", erothebest (407010); vento de nevasca, com um assobio que sobe e desce
  | 'wings-takeoff' // 3 trechos a cada 1,7 s: "Birds_flapping 3.wav", Adam_N (164475); "Birds_flapping 2.wav", Adam_N (164476); "Beating wings of a pigeon", gerardcatala (153277); bando levantando voo: guarda-chuva e pombo
  | 'wood-block' // "Claves_Oneshot_Smartphone_Recording_03", cabled_mess (368522); claves mais graves: madeira oca; geta, mokugyo pequeno, tamanco que bate
  | 'wood-clap' // 4 trechos a cada 0,35 s: "Wood_Knocks.aif", RutgerMuller (103998); "Wood_Knocks_2.aif", RutgerMuller (103999); nós dos dedos na madeira, mais agudo: hyōshigi, os dois blocos de madeira batidos
  | 'wood-crack' // 3 trechos a cada 0,8 s: "wood breaking.aiff", SoundCollectah (109359); "Crack_of_branch_2.wav", Adam_N (144945); galho quebrando
  | 'wood-creak' // 4 trechos a cada 2,3 s: "Big door creak.wav", jemburyturner (273466); "tree_creak_06.wav", Department64 (95264); "creaky_Stairs.wav", vacuumfan7072 (265754); porta velha, tronco seco ao vento (2) e escada: madeira que range; mais grave, viga ou árvore grande
  | 'wreck' // "Large Metal Vehicle Crashes", craigsmith (487143)
