/*
 * Shinrikai — dados iniciais de um banco novo.
 *
 * - NOTIFICATIONS: textos de "Ajuda" das telas (IDs usados pelo front: 1, 3, 4, 5, 6, 7).
 *   Os textos originais estão no banco antigo; ao migrá-lo, eles substituem estes.
 * - SUBJECTS: assuntos iniciais do vocabulário. O sistema não tem tela de cadastro de assuntos
 *   (o menu "Cadastro de assuntos" estava desativado no original) — inclua outros com:
 *     INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Nome');
 * - Amostra mínima de conteúdo (3 kanjis, 5 palavras, 2 conteúdos de gramática com exercícios e 1 texto),
 *   só para que cada tela tenha o que mostrar. O conteúdo didático completo não acompanha o código.
 *   Requisitos e data-id são buscados pelo título/kana, porque os IDs vêm das sequências.
 */

SET SQL DIALECT 3;

INSERT INTO NOTIFICATIONS (NTF_ID, NTF_MESSAGE) VALUES (1,
'<p><b>Transcrição para hiragana</b></p>
<p>Escolha um assunto. Para cada palavra escrita em kanji, digite a leitura em <b>hiragana</b> e clique em <b>Corrigir</b>.</p>
<p>As palavras erradas voltam no modo <b>Refazer erradas</b> até você acertá-las várias vezes seguidas.</p>');

INSERT INTO NOTIFICATIONS (NTF_ID, NTF_MESSAGE) VALUES (3,
'<p><b>Estudo de gramática</b></p>
<p>Os conteúdos estão agrupados por nível do JLPT. Os marcados com cadeado ainda não estão disponíveis: clique neles para ver o que precisa estudar antes.</p>
<p>Ao ler um conteúdo por alguns instantes, ele é considerado estudado e libera os conteúdos que dependem dele. Quando houver, use <b>Exercícios</b> para praticar.</p>');

INSERT INTO NOTIFICATIONS (NTF_ID, NTF_MESSAGE) VALUES (4,
'<p><b>Leitura de textos</b></p>
<p>As palavras sublinhadas estão no vocabulário. A leitura (furigana) das palavras que você ainda não estudou fica escondida: <b>clique na palavra</b> para vê-la.</p>
<p>As palavras que você clicar passam a ser revisadas até você aprendê-las.</p>');

INSERT INTO NOTIFICATIONS (NTF_ID, NTF_MESSAGE) VALUES (5,
'<p><b>Resolução de exercícios</b></p>
<p>Responda os exercícios em sequência: escolha uma alternativa e clique em <b>Corrigir</b>. O exercício seguinte é liberado após responder o atual.</p>
<p>Ao final é mostrado o total de acertos.</p>');

INSERT INTO NOTIFICATIONS (NTF_ID, NTF_MESSAGE) VALUES (6,
'<p><b>Estudo de vocabulário</b></p>
<p>Escolha um assunto e a direção (japonês para português ou português para japonês), escreva as traduções e clique em <b>Corrigir</b>.</p>
<p>Use <b>Repetir</b> para embaralhar a página e <b>Refazer erradas</b> para estudar só as palavras que você errou.</p>');

INSERT INTO NOTIFICATIONS (NTF_ID, NTF_MESSAGE) VALUES (7,
'<p><b>Leitura de kanjis</b></p>
<p>Escolha o nível do JLPT. Para cada kanji, escreva suas leituras em kana (uma por campo) e clique em <b>Corrigir</b>. O kanji só conta como acerto com todas as leituras certas.</p>
<p>Os kanjis errados voltam no modo <b>Refazer erradas</b>.</p>');

INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Geral');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Animais');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Comida');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Cores');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Corpo');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Família');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Números');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Tempo');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Lugares');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Verbos');
INSERT INTO SUBJECTS (SBJ_ID, SBJ_NAME) VALUES (NEXT VALUE FOR SUBJECTS_ID_GEN, 'Adjetivos');

INSERT INTO KANJI (KNJ_ID, KNJ_KANJI, KNJ_KANA, KNJ_ROMAJI, KNJ_JLPT, KNJ_INFO) VALUES (NEXT VALUE FOR KANJI_ID_GEN, '人', 'ひと,じん,にん', 'hito,jin,nin', 'N5', 'ex: 日本人 => にほんじん (japonês)');
INSERT INTO KANJI (KNJ_ID, KNJ_KANJI, KNJ_KANA, KNJ_ROMAJI, KNJ_JLPT, KNJ_INFO) VALUES (NEXT VALUE FOR KANJI_ID_GEN, '日', 'ひ,にち,に', 'hi,nichi,ni', 'N5', 'ex: 日本 => にほん (Japão)');
INSERT INTO KANJI (KNJ_ID, KNJ_KANJI, KNJ_KANA, KNJ_ROMAJI, KNJ_JLPT, KNJ_INFO) VALUES (NEXT VALUE FOR KANJI_ID_GEN, '本', 'ほん,もと', 'hon,moto', 'N5', 'ex: 本 => ほん (livro)');

INSERT INTO VOCABULARY (VCB_ID, VCB_KANA, VCB_ROMAJI, VCB_KANJI_1, VCB_SBJ_ID_1, VCB_TRANSLATION_1) SELECT NEXT VALUE FOR VOCABULARY_ID_GEN, 'ひと', 'hito', '人', SBJ_ID, 'pessoa' FROM SUBJECTS WHERE SBJ_NAME = 'Geral';
INSERT INTO VOCABULARY (VCB_ID, VCB_KANA, VCB_ROMAJI, VCB_KANJI_1, VCB_SBJ_ID_1, VCB_TRANSLATION_1) SELECT NEXT VALUE FOR VOCABULARY_ID_GEN, 'がくせい', 'gakusei', '学生', SBJ_ID, 'estudante,aluno' FROM SUBJECTS WHERE SBJ_NAME = 'Geral';
INSERT INTO VOCABULARY (VCB_ID, VCB_KANA, VCB_ROMAJI, VCB_KANJI_1, VCB_SBJ_ID_1, VCB_TRANSLATION_1) SELECT NEXT VALUE FOR VOCABULARY_ID_GEN, 'せんせい', 'sensei', '先生', SBJ_ID, 'professor' FROM SUBJECTS WHERE SBJ_NAME = 'Geral';
INSERT INTO VOCABULARY (VCB_ID, VCB_KANA, VCB_ROMAJI, VCB_KANJI_1, VCB_SBJ_ID_1, VCB_TRANSLATION_1) SELECT NEXT VALUE FOR VOCABULARY_ID_GEN, 'ほん', 'hon', '本', SBJ_ID, 'livro' FROM SUBJECTS WHERE SBJ_NAME = 'Geral';
INSERT INTO VOCABULARY (VCB_ID, VCB_KANA, VCB_ROMAJI, VCB_KANJI_1, VCB_SBJ_ID_1, VCB_TRANSLATION_1) SELECT NEXT VALUE FOR VOCABULARY_ID_GEN, 'にほん', 'nihon', '日本', SBJ_ID, 'Japão' FROM SUBJECTS WHERE SBJ_NAME = 'Lugares';

INSERT INTO GRAMMAR (GRM_ID, GRM_TITLE, GRM_LEVEL, GRM_BODY) VALUES (NEXT VALUE FOR GRAMMAR_ID_GEN, 'Partícula は', 'n5',
'<p>は (lida "wa") marca o tópico da frase: aquilo de que se vai falar.</p>
<ul><li><ruby><rb>私</rb><rt>わたし</rt></ruby>は ミラーです。 — <i>Eu sou o Miller.</i></li></ul>');
INSERT INTO GRAMMAR (GRM_ID, GRM_TITLE, GRM_LEVEL, GRM_BODY, GRM_REQUISITES) SELECT NEXT VALUE FOR GRAMMAR_ID_GEN, 'です', 'n5',
'<p>Substantivo + です fecha a frase de forma polida: "é", "sou".</p>
<ul><li><ruby><rb>私</rb><rt>わたし</rt></ruby>は <ruby><rb>学生</rb><rt>がくせい</rt></ruby>です。 — <i>Eu sou estudante.</i></li></ul>',
LPAD(GRM_ID, 3, '0') FROM GRAMMAR WHERE GRM_TITLE = 'Partícula は';

INSERT INTO EXERCISES (EXR_ID, EXR_GRM_ID, EXR_TEXT, EXR_OPTION_1, EXR_OPTION_2, EXR_OPTION_3, EXR_OPTION_4, EXR_RIGHT, EXR_LEVEL)
  SELECT NEXT VALUE FOR EXERCISES_ID_GEN, GRM_ID, '私「わたし」___ ミラーです。', 'を', 'は', 'に', 'で', 2, 'N5' FROM GRAMMAR WHERE GRM_TITLE = 'Partícula は';
INSERT INTO EXERCISES (EXR_ID, EXR_GRM_ID, EXR_TEXT, EXR_OPTION_1, EXR_OPTION_2, EXR_OPTION_3, EXR_OPTION_4, EXR_RIGHT, EXR_LEVEL)
  SELECT NEXT VALUE FOR EXERCISES_ID_GEN, GRM_ID, 'A：あの 人「ひと」は だれですか。
B：あの 人「ひと」___ 先生「せんせい」です。', 'は', 'を', 'へ', 'で', 1, 'N5' FROM GRAMMAR WHERE GRM_TITLE = 'Partícula は';
INSERT INTO EXERCISES (EXR_ID, EXR_GRM_ID, EXR_TEXT, EXR_OPTION_1, EXR_OPTION_2, EXR_OPTION_3, EXR_OPTION_4, EXR_RIGHT, EXR_LEVEL)
  SELECT NEXT VALUE FOR EXERCISES_ID_GEN, GRM_ID, '私「わたし」は 学生「がくせい」___。', 'ます', 'です', 'ません', 'か', 2, 'N5' FROM GRAMMAR WHERE GRM_TITLE = 'です';
INSERT INTO EXERCISES (EXR_ID, EXR_GRM_ID, EXR_TEXT, EXR_OPTION_1, EXR_OPTION_2, EXR_OPTION_3, EXR_OPTION_4, EXR_RIGHT, EXR_LEVEL)
  SELECT NEXT VALUE FOR EXERCISES_ID_GEN, GRM_ID, 'A：ミラーさんは 先生「せんせい」ですか。
B：いいえ、___。', '学生「がくせい」です', '学生「がくせい」ます', '先生「せんせい」です', '学生「がくせい」を です', 1, 'N5' FROM GRAMMAR WHERE GRM_TITLE = 'です';

INSERT INTO TEXTS (TXT_ID, TXT_TITLE, TXT_LEVEL, TXT_BODY)
  SELECT NEXT VALUE FOR TEXTS_ID_GEN, 'Apresentação', 'n5',
    '<ruby><rb>私</rb><rt>わたし</rt></ruby>は ミラーです。<br />' ||
    '<span class="stretchText" data-id="' || (SELECT VCB_ID FROM VOCABULARY WHERE VCB_KANA = 'がくせい') || '"><ruby><rb>学生</rb><rt>がくせい</rt></ruby></span>です。<br />' ||
    '<span class="stretchText" data-id="' || (SELECT VCB_ID FROM VOCABULARY WHERE VCB_KANA = 'にほん') || '"><ruby><rb>日本</rb><rt>にほん</rt></ruby></span>の <span class="stretchText" data-id="' || (SELECT VCB_ID FROM VOCABULARY WHERE VCB_KANA = 'ほん') || '"><ruby><rb>本</rb><rt>ほん</rt></ruby></span>が すきです。'
  FROM RDB$DATABASE;
INSERT INTO EXERCISES (EXR_ID, EXR_TXT_ID, EXR_TEXT, EXR_OPTION_1, EXR_OPTION_2, EXR_OPTION_3, EXR_OPTION_4, EXR_RIGHT, EXR_LEVEL)
  SELECT NEXT VALUE FOR EXERCISES_ID_GEN, TXT_ID, 'ミラーさんは ___です。', '先生「せんせい」', '学生「がくせい」', '日本人「にほんじん」', '会社員「かいしゃいん」', 2, 'N5' FROM TEXTS WHERE TXT_TITLE = 'Apresentação';

COMMIT;
