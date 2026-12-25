---
last_mapped: 2026-11-30T00:46:01Z
total_files: 167
total_tokens: 172409
---

# Codebase Map

> Gerado pelo Cartographer. Último mapeamento: 2026-11-30T00:46:01Z.
> Contagem de tokens estimada (bytes ÷ 4) sobre os arquivos rastreados, sem `package-lock.json` e imagens.

O Shinrikai é o sistema hipermídia adaptativa para estudo de japonês do TCC de Éverton C. M. Nienow (UCS).
Esta é a versão portada de ASP.NET MVC 5 / .NET Framework 4.5 / IIS para **.NET 10 (API e interface em
Kestrel, processos separados) + React**, mantendo o banco **Firebird**. O valor acadêmico está nas 4 técnicas de adaptatividade de
`Nienow.Shinrikai.Core/Adaptive`, testadas 1:1 contra cópias literais do código original. A anotação
adaptativa (`AdaptiveAnnotation`) e a variação de páginas (`PageVariation`) são acréscimos sem equivalente no legado.

## Visão geral do sistema

```mermaid
graph TB
    subgraph Browser
        SPA["ClientApp — React 18 + Vite<br/>páginas, WordDrill, ContentReader, RichEditor (TipTap)"]
    end
    subgraph Web["Nienow.Shinrikai.Web — Kestrel :5090"]
        Static["wwwroot (build do React)<br/>+ fallback index.html"]
        Yarp["YARP<br/>/api/* → API"]
    end
    subgraph API["Nienow.Shinrikai.Api — Kestrel :5080"]
        Ctl["Controllers /api/*<br/>(JWT, roles)"]
        Exc[ApiExceptionHandler]
        Jwt[JwtTokenService]
    end
    subgraph Domain["Módulos de domínio (repositório + serviço)"]
        User
        Vocab["Vocabulary + Transcription"]
        Kanji
        Grammar
        Text
        Exercises
        Dictionary
        Monitoring
    end
    subgraph Base
        Core["Core<br/>Enums, Response, Adaptive/*"]
        DB["DataBaseConn<br/>ShinrikaiDB, DbExtensions"]
        Helper["Helper<br/>Monitor, ShuffleList"]
    end
    FDB[("Firebird 5<br/>SHINRIKAI_LEGADO.FDB")]

    Static -- "index.html, assets" --> SPA
    SPA -- "fetch /api + Bearer" --> Yarp
    Yarp --> Ctl
    Ctl --> Jwt
    Ctl --> Domain
    Ctl -. erros .-> Exc
    Dictionary --> Vocab
    Domain --> Core
    Domain --> DB
    Core --> Helper
    DB --> Helper
    DB --> FDB
```

## Estrutura de diretórios

```
Nienow.Shinrikai.sln            solution (13 projetos + pasta tests)
Directory.Build.props           net10.0, Nullable on, ImplicitUsings OFF, LangVersion latest
global.json                     SDK 10.0.100, rollForward latestFeature
.editorconfig                   namespaces em bloco, usings fora do namespace, System primeiro
Nienow.Helper/                  Monitor (POCO de contadores), ExtensionMethods (ShuffleList)
Nienow.Shinrikai.Core/          Enums.cs (EJLPT, ESex, EStudyStatus), Response.cs, Paging.cs, Mastery.cs + Adaptive/ (algoritmos puros)
Nienow.DataBaseConn/            conexão Firebird, helpers ADO.NET parametrizados
Nienow.Shinrikai.User/          login, cadastro, papéis, notificações de ajuda
Nienow.Shinrikai.Vocabulary/    vocabulário, assuntos e transcrição
Nienow.Shinrikai.Kanji/         leitura de kanjis e leituras exigidas por nível
Nienow.Shinrikai.Grammar/       mapa adaptativo
Nienow.Shinrikai.Text/          leitura com stretchtext
Nienow.Shinrikai.Exercises/     ordenação adaptativa
Nienow.Shinrikai.Dictionary/    DictionaryService.cs — busca em memória sobre o vocabulário
Nienow.Shinrikai.Battle/        criatura que cada modalidade de estudo desafia (BATTLES) e o que o administrador define para cada criatura (CREATURES: liberada aos professores e ordem); as que cada usuário derrotou com o conteúdo dominado (VICTORIES, as medalhas)
Nienow.Shinrikai.Monitoring/    log INTERACTIONS (dados da pesquisa) + MonitorStore e KnowledgeStore (tabelas *_MONITOR)
Nienow.Shinrikai.Api/           API (só /api): Program.cs, Controllers/, Models/, Auth/, ApiExceptionHandler, appsettings*
Nienow.Shinrikai.Web/           interface: Program.cs (arquivos estáticos + fallback + YARP), appsettings*
Nienow.Shinrikai.Web/ClientApp/ front React + Vite + TipTap + Recharts (build vai para Nienow.Shinrikai.Web/wwwroot)
tests/Nienow.Shinrikai.Tests/   xUnit; Legacy/ = cópias literais do código original (oráculo)
database/                       schema.sql, seed.sql e scripts PowerShell (criar, conectar, promover)
database/docker/                init-shinrikai.sh: schema + seed no Firebird do container (só na criação)
database/import/                conteúdo didático exportado do banco; fora do Git, só na máquina local
docs/                           este mapa e relatórios das importações N5
*/Dockerfile                    imagens da API e da interface (contexto: raiz do repositório)
compose.yaml, .env.example      Firebird 5.0.4 + API + interface; segredos no .env (ignorado pelo git)
docker-publish.bat              compila o React no Windows e sobe os containers (o WSL fica em 2 GB)
infra/                          Azure: Bicep (Container Apps, VM do Firebird, VNet, identidade OIDC do GitHub), cloud-init, deploy.ps1
azure-publish.bat               confere Docker, az login e gh auth e roda infra/deploy.ps1
.github/workflows/build.yml     CI: build, testes, Sonar (não bloqueante), build do ClientApp, imagens Docker
.github/workflows/deploy.yml    depois do Build no master: imagens no ACR e atualização dos Container Apps
.claude/launch.json             servidores de preview: API :5080, Vite :5173 e host da interface :5090
```

## Guia dos módulos

### Grafo de dependências

```
Helper            (sem referências)
Core              → Helper
DataBaseConn      → Helper   (+ FirebirdSql.Data.FirebirdClient 10.3.4, Microsoft.Extensions.Options)
User, Vocabulary, Kanji, Grammar, Text, Exercises, Monitoring → DataBaseConn, Core
                    (Monitoring + Microsoft.Extensions.Logging.Abstractions)
Vocabulary, Kanji, Grammar, Text, Exercises → Monitoring   (IMonitorStore, IKnowledgeStore)
Vocabulary        → Kanji                (escrita das palavras de estudo no nível do aluno)
Dictionary        → Core, Vocabulary
Shinrikai.Api     → todos os anteriores  (+ JwtBearer 10.0.12, Swashbuckle 10.3.1)
Shinrikai.Web     (sem referências a projetos; + Yarp.ReverseProxy 2.3.0) — fala com a API só por HTTP
Tests             → Core, Vocabulary, User, Kanji, Grammar, Text, Exercises, Dictionary
```

### Nienow.Helper

| Arquivo | Propósito | Tokens |
|---|---|---|
| `Monitor.cs` | POCO de contadores por usuário/item: `ID, UsrID, VcbID, FailCounter, Counter, SuccessCounter, LastHittedTime`; `IsNew => ID == -1` | 258 |
| `ExtensionMethods.cs` | `ShuffleList` (Fisher-Yates, `Random` injetável) | 388 |

O nome `Monitor` colide com `System.Threading.Monitor`: todo arquivo que o usa declara
`using Monitor = Nienow.Helper.Monitor;`.

### Nienow.Shinrikai.Core

| Arquivo | Propósito | Tokens |
|---|---|---|
| `Enums.cs` | `EJLPT {None, N5..N1}`, `ESex`, `EStudyStatus` | — |
| `Response.cs` | `Response {OK, Message; Ok(), Fail()}` | — |
| `Paging.cs` | `Paginate()` em páginas de 10 (`PageSize`) | — |
| `Mastery.cs` | Domínio de um conteúdo (assunto + modalidade do vocabulário, ou nível de kanji), que dá a medalha: todo item tem monitor do aluno e nenhum tem contador > 0. Vem de `GetMasteryAsync` do `VocabularyService` e do `KanjiService` | — |
| `Adaptive/JlptLevel.cs` | `HasEnoughLevel(user, content, restrict)` = `content <= user + (restrict ? 0 : 1)`; `Normalize` e `Parse` (texto → `EJLPT`, ignorando caixa) usados pelos módulos | 329 |
| `Adaptive/FragmentVariation.cs` | Técnica 4.1: contadores de vocabulário, kanji, transcrição, stretchtext, exercícios | 911 |
| `Adaptive/AdaptiveMap.cs` | Técnica 4.2: pré-requisitos de gramática, 20 s para declarar conhecimento | 652 |
| `Adaptive/Stretchtext.cs` | Técnica 4.3: notação `漢字「かんじ」`→`<ruby>`, esconder `<rt>` de palavras conhecidas | 995 |
| `Adaptive/AdaptiveOrdering.cs` | Técnica 4.4: filtra exercícios por nível e embaralha; `AllExercisesTake = 10` | 299 |
| `Adaptive/AdaptiveAnnotation.cs` | Anotação adaptativa (sem equivalente no legado, logo sem oráculo): `EStudyStatus` de cada item do mapa de gramática e textos, pelo conhecimento declarado e pelo `EXE_MONITOR` | ~480 |
| `Adaptive/PageVariation.cs` | Variação de páginas (sem equivalente no legado): `IsApt` pelo JLPT e pelo `VOC_MONITOR` do assunto na modalidade da sessão; `IsDifficult` (erro pendente ou mais erros que acertos); `Options` da variante de múltipla escolha, com uma alternativa difícil | — |

**Regras exatas** (copiadas do original, ver testes):
- `FragmentVariation.Apply`: no acerto, se `Counter <= limiar` então `Counter = 0`, `SuccessCounter++` e
  `LastHittedTime = agora`; senão `Counter--`. No erro, se `Counter <= 0` então `FailCounter++`, e sempre
  `Counter = 10`.
  - Limiar 1 em vocabulário e kanji, limiar **0** em transcrição (quirk do original).
  - `RegisterLackOfKnowledge`: `FailCounter++` só se `Counter == 0`, e então `Counter = 10`.
  - `ApplyExercise`: só acumula sucesso/falha, não usa `Counter`.
- `AdaptiveMap.IsUnlocked` = `HasEnoughLevel(restrict) || (hasKnowledge && HasEnoughLevel(não restrito))`.
  `HasKnowledge` compara a quantidade declarada com `raw.Split(';').Length`.
- `Stretchtext.ShouldHideFurigana(counter)` = `counter is null || counter == 0`.
- `AdaptiveOrdering.Select`: mantém os exercícios com `HasEnoughLevel` não restrito, embaralha e, na lista
  geral, pega 10.

**Anotação adaptativa** (`AdaptiveAnnotation.Status(unlocked, read, exercises, monitors, userLevel)`, nesta ordem):
1. Não liberado → `Locked`.
2. Só contam os exercícios do item com `HasEnoughLevel` não restrito (acima de usuário + 1 são ignorados).
3. Sem exercícios contáveis → `read ? Studied : New`.
4. Algum exercício respondido com `FailCounter > SuccessCounter` → `Review` (mesmo sem ter lido).
5. Todos os exercícios com `SuccessCounter > 0` → `Mastered`.
6. Lido, ou algum exercício acertado → `Studied`; senão `New`.

**Variação de páginas** (`PageVariation`, só no estudo de vocabulário, via `VocabularyService.ApplyVariationAsync`,
que a controller aplica sobre a sessão do `GenerateAsync` intacto):
1. `IsApt(userLevel, monitors)` com os `VOC_MONITOR` das palavras do assunto, na modalidade da sessão: mais `FailCounter` que `SuccessCounter`
   → não apto; sem JLPT (`None`) precisa ainda de `SuccessCounter` ≥ 10 (uma página); com JLPT, apto.
2. `multipleChoice` nulo → vale a recomendada: múltipla escolha se não apto, digitação se apto. Com valor, vale
   a escolha do aluno, sem bloqueio.
3. O front guarda a escolha com a aptidão da época (`localStorage["shinrikai.vocabulary.variation.<userId>"]`,
   `{multipleChoice, apt}`); quando a sessão volta com outra aptidão, a escolha é descartada e vale a recomendada.
4. Na múltipla escolha cada item leva `Options`: a primeira resposta válida + até 3 respostas de outras palavras
   do assunto que não são válidas para ele (`OptionCount = 4`). Uma delas vem das palavras `IsDifficult` do aluno
   (`Counter > 0` ou `FailCounter > SuccessCounter`); as demais são sorteadas preferindo as outras. A correção é a
   mesma (`CheckAnswersAsync`).
5. Depois da correção, `ExplainMistakesAsync` dá `Meaning` a cada resposta errada que é a resposta certa de outra
   palavra do assunto (a alternativa marcada por engano ou um texto digitado), e a tela mostra "“X” é a tradução de Y".

`read` = item em `GRA_MONITOR`/`TEX_MONITOR`. Liberado = `AdaptiveMap.IsUnlocked` na gramática e só
`HasEnoughLevel` não restrito nos textos (sem pré-requisitos).

### Nienow.DataBaseConn

| Arquivo | Propósito | Tokens |
|---|---|---|
| `ShinrikaiDB.cs` | `IShinrikaiDb.OpenAsync`, `DbExtensions` sobre `IShinrikaiDb` (QueryAsync, QuerySingleOrDefaultAsync, ScalarAsync, ExecuteAsync em transação própria, Get*, InClause), `DatabaseUnavailableException` + `Explain()` | 2235 |

- Cada operação abre uma `FbConnection` nova (o pool é do driver); cada escrita é uma transação própria.
- Parâmetros sempre como tuplas `("@NOME", valor)`. Só nomes de tabela e coluna vindos de conjuntos
  fechados são interpolados.
- `GetNullableString` faz `TrimEnd()`, porque `CHAR` do Firebird vem com espaços à direita.
- Connection string vazia ou com `CONFIGURE_ME` lança `DatabaseUnavailableException`, que a API
  transforma em 503.

### Nienow.Shinrikai.Monitoring (stores de monitor)

Além do log INTERACTIONS (ver Módulos de domínio), o projeto guarda o acompanhamento por item que os
outros módulos usam; por isso Vocabulary, Kanji, Grammar, Text e Exercises o referenciam.

| Arquivo | Propósito | Tokens |
|---|---|---|
| `MonitorStore.cs` | `IMonitorStore` (contadores VOC/TRL/KAN/EXE_MONITOR: `GetAsync`, `GetCountersAsync`, `GetManyAsync` com o `Monitor` inteiro por item, `SaveAsync`; `UpdateAsync` = ler ou criar, aplicar a regra e gravar; `EnsureVocabularyModesAsync` leva um banco antigo ao `VMN_MODE`), injetado direto nos serviços | 1900 |
| `KnowledgeStore.cs` | `IKnowledgeStore` (conhecimento declarado em GRA/TEX_MONITOR: `DeclareAsync`, `GetDeclaredAsync`) | 765 |

**Tabelas de monitor** (registro `MonitorTable` / `KnowledgeTable`):

| Tabela | Prefixo | Coluna do item | Generator | Observação |
|---|---|---|---|---|
| `VOC_MONITOR` | `VMN_` | `VMN_VCB_ID` | `VOCMONITOR_ID_GEN` | vocabulário, uma linha por modalidade em `VMN_MODE` (`JA`/`PT` = idioma da resposta, `KANA`/`KANJI`): `MonitorTables.Vocabulary(toJapanese, useKanji)` |
| `TRL_MONITOR` | `TMN_` | `TMN_VCB_ID` | `TRLCMONITOR_ID_GEN` | transcrição **e** palavras do stretchtext |
| `KAN_MONITOR` | `KMN_` | `KMN_KNJ_ID` | `KANMONITOR_ID_GEN` | kanji |
| `EXE_MONITOR` | `EMN_` | `EMN_EXR_ID` | `EXEMONITOR_ID_GEN` | exercícios, sem coluna de contador |
| `GRA_MONITOR` | `GMN_` | `GMN_GRM_ID` | `GRAMONITOR_ID_GEN` | conhecimento declarado (gramática) |
| `TEX_MONITOR` | `TMN_` | `TMN_TXT_ID` | `TEXMONITOR_ID_GEN` | conhecimento declarado (texto) |

### Módulos de domínio

Todos seguem o mesmo padrão de arquivos: `XModel.cs` (modelos, `T*` = linha do banco, e DTOs),
`XRepository.cs` (interface e classe, só SQL) e `XService.cs` (regras e validação, com `TimeProvider` e
`Random` injetáveis). O Vocabulary guarda os modelos em `Model/TWord.cs`.
A lógica pura fica em métodos estáticos (`BuildSession`, `BuildMap`, `BuildList`, `Check`, `Validate`),
que são o que os testes cobrem.

| Módulo | Arquivo principal | Tabelas | Pontos-chave |
|---|---|---|---|
| User | `UserModel.cs`, `UserRepository.cs`, `UserService.cs`, `PasswordHasher.cs` | USERS, NOTIFICATIONS, NOT_STATUS | `Roles.FromUserType`: A=Administrator, T=Teacher, resto=Student; `ContentEditors = "Administrator,Teacher"`; login sem diferenciar caixa (`UPPER(USR_LOGIN)`); senha PBKDF2-SHA256 com 600.000 iterações, texto puro legado aceito e convertido no login (`ReplacePasswordAsync` otimista, `WHERE USR_PASS = @OLD`); cadastro nunca define papel; perfil próprio (`TProfileUpdate`, `UpdateProfileAsync`: e-mail único, troca de senha exige a atual); `MinPasswordLength = 5` |
| Vocabulary | `Model/TWord.cs`, `VocabularyRepository.cs`, `VocabularyService.cs`, `SubjectRepository.cs`, `SubjectService.cs` | VOCABULARY, SUBJECTS, VOC_MONITOR | palavra com até 3 "formas" (kanji, assunto, traduções separadas por vírgula, imagem, áudio); sessão inteira em páginas de 10 vai ao cliente; correção por ID no servidor: kana e kanji exatos, português ignora acento, caixa e espaços nas pontas. `useKanji`: pergunta na forma em kanji com o kana em `Reading` e resposta na forma em kanji. Acerto com `useKanji` conta também como acerto em kana na mesma direção; o erro não passa, e o acerto em kana nunca mexe no kanji. Revisão em kanji: `CountKanjiReviewAsync` e `GenerateKanjiReviewAsync` pegam as palavras com kanji no nível do aluno que ele já acerta em kana (algum sucesso, contador 0) e ainda não em kanji. Assuntos: nome obrigatório, até 150, único sem caixa; exclusão recusada se alguma palavra usa. Escrita no nível: `KanjiWritingService.cs` (`IKanjiWritingService`, scoped, sobre `KanjiService.GetWritingAsync` + `TWord.WriteKanji`; sem nível, N5); geração, variação, correção e explicação recebem o nível do aluno (`userLevel`) e escrevem as palavras lidas; cadastro, mídia e dicionário leem a forma completa |
| Transcription | `TranscriptionRepository.cs`, `TranscriptionService.cs` | VOCABULARY, TRL_MONITOR | só palavras com kanji no assunto, depois da escrita no nível do aluno (a que fica só em kana sai); limiar 0; `SearchKanjiWordAsync` (até 10) alimenta o editor de textos |
| Kanji | `KanjiModel.cs`, `KanjiRepository.cs`, `KanjiService.cs`, `ReadingRequirements.cs` | KANJI, KAN_MONITOR, VOCABULARY (leitura) | `CheckReading` soma bits 1/2/4, leitura repetida não conta; só os kanjis do nível escolhido (o N1 traz também os sem nível); `Normalize` grava em maiúsculas. Extensão: campos = leituras usadas pelas palavras de treino do nível (`ReadingRequirements`, até 3, mínimo 1); qualquer leitura cadastrada é aceita. `Write`: forma em kanji no nível do aluno (kanji acima do nível vira kana), exposta por `GetWritingAsync` para o `KanjiWritingService` do Vocabulary |
| Grammar | `GrammarModel.cs`, `GrammarRepository.cs`, `GrammarService.cs` | GRAMMAR, GRA_MONITOR, EXERCISES e EXE_MONITOR (leitura) | `GRM_REQUISITES` = `"001;002;010"`; nível nulo = N5; mapa agrupado por nível com desbloqueados primeiro; cada item leva `Status` (`AdaptiveAnnotation`), por isso o serviço também recebe `IMonitorStore` |
| Text | `TextModel.cs`, `TextRepository.cs`, `TextService.cs` | TEXTS, TEX_MONITOR, TRL_MONITOR, EXERCISES e EXE_MONITOR (leitura) | `ListAsync(userId, nível)` devolve `Status` por texto; liberação só por nível (sem pré-requisitos); `GetForReadingAsync` converte a notação antiga e esconde furigana conforme `TRL_MONITOR`; clique na palavra → `RegisterLackOfKnowledge` |
| Exercises | `ExerciseModel.cs`, `ExerciseRepository.cs`, `ExercisesService.cs` | EXERCISES, EXE_MONITOR | `ExerciseQuestion` **não** leva a resposta certa; lista geral exclui exercícios de texto e pega 10; mensagem de erro cita o texto da opção |
| Dictionary | `DictionaryService.cs` | VOCABULARY, SUBJECTS (via `IVocabularyRepository`) | carrega todo o vocabulário e busca em memória; ordem exato → prefixo → contém (`IndexOf > 0`); sensível a maiúsculas; a mesma palavra pode sair repetida |
| Monitoring | `MonitoringRepository.cs`, `MonitoringService.cs`, `MonitoringModel.cs` | INTERACTIONS | log de pesquisa por tela/ação/opção; falhas viram warning e nunca derrubam a requisição; a data vem do `TimeProvider` e os textos são cortados no tamanho das colunas. `GetUsageAsync` resume o log para a tela de uso (`UsageReport`: totais, telas, funções e dias; período com o último dia inclusive; "só alunos" deixa de fora quem tem `USR_TYPE` A ou T) |

### Nienow.Shinrikai.Api (API)

| Arquivo | Propósito | Tokens |
|---|---|---|
| `Program.cs` | Kestrel (endpoints da config, 20 MB de corpo), proxy reverso opcional, DI, JWT, Swagger (só Development). Não serve o SPA | ~1.950 |
| `ApiExceptionHandler.cs` | `DatabaseUnavailableException` → 503 com explicação; demais → 500 (detalhe só em Development) | 563 |
| `DatabaseMigration.cs` | `BackgroundService` que, ao iniciar, cria `USERS.USR_CREATED`, `USR_DELETED` (exclusão lógica) e as tabelas `BATTLES`, `CREATURES` e `VICTORIES` se faltarem, separa o `VOC_MONITOR` por modalidade (cada linha antiga vira uma por modalidade, com os mesmos contadores), renomeia em `INTERACTIONS` o "Proxima anterior" do original para "Pagina anterior" e chama `UserService.HashPlainPasswordsAsync` (até 5 tentativas) | — |
| `Auth/JwtTokenService.cs` | `JwtOptions`, emissão HMAC-SHA256 (480 min), claim `shinrikai_session`, `User.UserId()/SessionId()` e `User.Jlpt(users)` (nível lido do banco) | 874 |
| `Models/*Model.cs` | Corpos de requisição e resposta da API, um arquivo por controller (`AuthModel.cs`: `LoginRequest`, `AuthenticatedUser`, `UserInfo`; `ProfileModel.cs`: `UserProfile`…), os formulários de cadastro (`KanjiForm`, `WordForm`) e `FormFileExtensions.ReadBytes` | — |
| `Controllers/*.cs` | 11 controllers, 52 ações. Base `ShinrikaiController` (`[Authorize]`, `Log` em INTERACTIONS com o nome da tela, nível do usuário, `Result`); `StudyController` acrescenta `POST interactions` (vocabulário, transcrição, kanjis), que só aceita as ações de navegação e as que o controller declara | ~7.800 |
| `appsettings*.json`, `Properties/launchSettings.json` | Kestrel `http://localhost:5080`, `ReverseProxy:Enabled`, `Jwt:*`, connection string (perfil `Shinrikai`) | ~300 |

**DI:** `TimeProvider`, `IShinrikaiDb`, `JwtTokenService`, `IMonitorStore` e `IKnowledgeStore` são
singletons. Repositórios e serviços (inclusive `ISubjectRepository`/`SubjectService` e
`IMonitoringRepository`/`IMonitoringService`) são scoped; `DatabaseMigration` é hosted service.
`ForwardedHeaders` só com `ReverseProxy:Enabled`. Enums trafegam como string (`JsonStringEnumConverter`).
O nível do aluno é relido do banco (`Jlpt`), então mudar o nível no perfil vale sem novo
login; já o papel vem do JWT e exige novo login.

**Endpoints** (todos sob `/api`; `[Authorize]` exceto login e signup; **Ed** = Administrator ou Teacher):

| Controller | Endpoints |
|---|---|
| `auth` | `POST login`, `POST signup` (anônimos; signup força `Type = null`); `GET me`; `POST logout` (só registra a interação) |
| `profile` | `GET /`; `PUT /` (dados do próprio usuário; login e papel não mudam) |
| `subjects` | controller inteiro Ed: `GET /`, `GET {id}`, `POST /`, `PUT {id}`, `DELETE {id}` |
| `vocabulary` | `GET subjects`; `POST sessions` (`{subjectId, toJapanese, mistakes, useKanji, multipleChoice?, kanjiReview?}`; devolve `apt` e `multipleChoice` efetivos; `kanjiReview` gera a revisão em kanji); `GET kanji-review?subjectId=&toJapanese=` (quantas palavras a revisão teria); `POST check` (`{subject, toJapanese, useKanji, answers}`, 1–10 respostas); `POST interactions`; `GET words/{id}/{image\|audio}/{1-3}`; Ed: `GET words/{id}`, `GET words?kana=`, `POST words` (multipart) |
| `transcription` | `GET subjects`; `POST sessions`; `POST check`; `POST interactions`; `GET kanji-words?term=` |
| `kanjis` | `POST sessions`; `POST check` (com `level`, ordena as leituras exigidas); `POST interactions`; `GET {id}/image`; Ed: `GET ?letter=`, `GET readings?letter=`, `POST /` (multipart) |
| `grammar` | `GET /` (mapa); `GET {id}`; `GET {id}/requisites`; `POST {id}/knowledge`; Ed: `GET all?jlpt=`, `GET {id}/edit`, `POST /` |
| `texts` | `GET /`; `GET {id}` (furigana adaptada); `POST {id}/knowledge`; `POST words/{wordId}/lack-of-knowledge`; Ed: `GET {id}/edit`, `POST /` |
| `exercises` | `GET ?grammarId=&textId=` (ids); `GET {id}`; `POST {id}/check`; Ed: `GET edit?id=&grammarId=&textId=`, `POST /` |
| `dictionary` | `POST interactions`; `GET search?term=&type=General\|Japanese\|Portuguese` |
| `notifications` | `GET {id}?force=`; `POST {id}/understood` (ids de ajuda: 1 transcrição, 3 gramática, 4 texto, 5 exercícios, 6 vocabulário, 7 kanji). Herda de `ControllerBase`, não registra em INTERACTIONS |
| `battles` | `GET /`; `PUT {modality}` (Ed; só criatura liberada aos professores); definições das criaturas, para todos: `GET creatures` (Ed), `PUT creatures/{creature}` (`{forTeachers}`) e `PUT creatures` (`{creatures}`, a ordem), só Administrator; medalhas do próprio usuário: `GET victories` (`[{creature, count, first}]`, da mais recente para a mais antiga) e `POST victories` (`{creature, modality, subjectId, toJapanese, useKanji, level}`; devolve o `Mastery` `{unseen, pending, mastered}` e só grava, e registra "Ganhar medalha", com o conteúdo dominado) |
| `usage` | controller inteiro Administrator: `GET ?from=&until=&studentsOnly=` (datas `yyyy-mm-dd`, as duas inclusive; vazias deixam o período aberto). Não registra em INTERACTIONS, para o relatório não contar a si mesmo |

`GET /api/grammar` e `GET /api/texts` devolvem `status` (`EStudyStatus`) em cada item.

### Nienow.Shinrikai.Web (interface)

| Arquivo | Propósito | Tokens |
|---|---|---|
| `Program.cs` | Kestrel, `UseDefaultFiles` + `UseStaticFiles` (wwwroot), `MapReverseProxy` (YARP) e `MapFallbackToFile("index.html")` | ~250 |
| `appsettings.json` | Kestrel `http://localhost:5090`; seção `ReverseProxy`: rota `/api/{**catch-all}` → cluster `api` (`http://localhost:5080/`) | ~200 |
| `Nienow.Shinrikai.Web.csproj` | `ClientApp/**` fora do conteúdo publicável; alvo `PublishClientApp` roda `npm ci` + `npm run build` no `dotnet publish` e inclui o `wwwroot` (`-p:SkipClientApp=true` pula o npm) | ~450 |

Não referencia a API nem o domínio: a única ligação é o endereço HTTP do cluster. Com a API fora do ar,
`/api/*` responde 502.

### Nienow.Shinrikai.Web/ClientApp (React)

| Área | Arquivos | Tokens |
|---|---|---|
| Entrada e shell | `main.tsx`, `App.tsx` (`RequireAuth`, cabeçalho, menus Aluno/Professor), `menu.tsx` (itens de menu que também geram as rotas) | ~1.700 |
| API e auth | `api/client.ts` (`api<T>()`, `post`, `fire` para logs sem esperar, `fetchBlobUrl` para mídia autenticada; token no `sessionStorage`; 401 com token limpa o token e chama o handler; falha de rede ou 502/503 deixa a requisição esperando `GET /api/health` responder e a reenvia, com `components/ServerStatus.tsx` cobrindo a tela), `api/types.ts` (DTOs, inclusive `StudyStatus` e `UserProfile`), `auth/AuthContext.tsx` (`user`, `isEditor`, `login`, `logout`, `updateUser`; reidrata com `GET /auth/me`) | ~1.900 |
| Componentes | Em `components/`: na raiz a interface comum (`Dialogs`, `common`, `Help`, `Drill`, `WordDrill` etc.); `battle/` tem `Battle`, o registro `creatures.ts` (cada criatura e as folhas de estilo dela baixadas só quando aparecem, por `lazyArt.ts`, da raiz), `lore.ts`, a geometria `art.ts` e a sonoplastia: `score.ts` é o motor, que toca a partitura da criatura (`scores/<chave>.ts`, baixada com ela) no relógio das animações dela sem o desenho saber, `foley.ts` e `dragonFoley.ts` os gestos comuns, e na raiz `sound.ts` a síntese e o tocador e `recordings.ts` o catálogo das gravações CC0 de `public/sounds`, com autor e número (os três dragões cibernéticos têm agendador próprio, o `useSound` de `CyberDragon.tsx` e de `CyberDragonII.tsx`, com os sons em `monsters/cyber/sounds.ts`); `medals/` as medalhas das criaturas derrotadas (`Medal.tsx` desenha fita, aro e esmalte; `medals.ts` é o registro, com uma entrada obrigatória por criatura; o relevo de cada uma fica em `emblems/`, sem conteúdo sensível); `monsters/` as criaturas, com as peças compartilhadas (`MouthCorner`, `Skeleton`, `Mech`, `proportions` e os tipos de paleta e expressão do rosto, em `Face`) em `monsters/parts/` e as maiores divididas em pasta própria (a Nure-onna, em `nure/`, é animada por um rig: `rig.ts` calcula a cada quadro braços, dedos em 3D, cabelo, tronco e serpente e preenche os traços marcados com `data-r`; os gestos são trilhas em `gestures.ts`, e os dois ciclos da isca, com a água e o rosto, em `bath.ts`; o rosto semirrealista das nove personagens femininas sai de `face/` (`Face`, `Eye`, `Lips`, `Nose`, `Neck`; as medidas de cada uma são `features` no `look.ts` dela, ou no arquivo principal da Ningyo e da Kitsune, e `skull.ts` tem o mapa das peças desenhadas para o crânio antigo, de `parts/Face`); o cabelo da Yuki-onna, da Ningyo e da Hone-onna é pintado em canvas por `hair/`: `mass.ts` são as massas entre duas guias, com o vento, a inclinação da cabeça e a queda, `wind.ts` a rajada, que o quimono da Yuki-onna (`yuki/robe.ts`) também segue, `brushes.ts` quem pinta no relógio da figura e `Locks.tsx` o lugar dele no svg; os braços e as mãos das nove personagens femininas saem de `body/`: `hand.ts` e `arm.ts` desenham, `clips.ts` são as trilhas, `pose.ts` compõe a pose (repouso da faixa, passagem de uma a outra e reações), `rig.ts` tem o relógio (`useClock`) e o membro (`limbOf`), `stage.ts` a isca de 24 s da tamamo e da jorōgumo, `sleeve.ts` e `osode.ts` as mangas que mais de uma veste, e `kin.ts` a conta em 3D, que o dragão demoníaco também usa; na pasta de cada uma, `gestures.ts` é a coreografia, `rig.ts` a liga aos ossos, à manga e ao que a mão segura, com `drawSplitHand` para pôr os dedos dos dois lados do objeto, e `Arms.tsx` tem os traços; a ubume e a yamahime usam também o tronco e o cabelo da Nure-onna; a ubume tem gestos, roupa e feridas próprias em `ubume/`, um degrau de dano por ponto de vida; o dracolich, em `dracolich/`, abre uma ferida por degrau de dano, lido do contexto `Wounded`, e tem os laços em SMIL, no `Loop.tsx`, porque em CSS eles pesavam no Firefox; a kitsune, em `kitsune/`, gera todo o pelo como lâminas em `fur.ts` e abre um ferimento e uma trinca na joia por ponto de vida); `scenes/` os cenários (os maiores divididos em pasta própria, como `pandemonium/`, do dragão demoníaco, em que o parado é uma imagem só e o vivo recebe a faixa `s`, `graveyard/`, do dragão de ossos, `inari/`, da kitsune, e `nastrond/`, do dracolich; o que não se mexe em Náströnd entra em `Still.tsx`, que o rasteriza uma vez e o troca por uma imagem: quem mudar o desenho de um trecho com o app aberto recarrega a página, e o que se anima fica fora dele); `places/` os lugares da página Lugares (`places.ts`, as estações e a cópia parada da troca, `freeze`, em `season.ts`; o Sagano Torokko em `sagano/`, em quatro svgs empilhados: a cena e a frente congeladas na troca, e entre elas o trem e os barcos, que nunca congelam e seguem andando em todas as estações; o Fushimi Inari Taisha em `fushimi/`: uma câmera em perspectiva única (`p3`, em metros, em `layout.ts`), a trilha dos torii (`trail`) e as partes montadas em `Forest`, `Romon`, `Court`, `Torii`, `Life`, `Front`, `Sky`, `Weather` e `Night`; quem mover prédio ou canteiro atualiza `COVERED` em `hill.ts`, onde a mata não é gerada; Caxias do Sul em `caxias/`: a Réplica de Caxias 1885 por uma câmera em metros (`p3`, `g3`, `layout.ts`), com as construções em `built.ts` e o acabamento e o pátio em `yard/`, as araucárias por hábito de copa em `araucaria.ts`, o parreiral em `Vineyard` e `vines/`, o primeiro plano em `Frame` e `near/`, a roda de chimarrão em `mate/` (uma volta de 16 s no `Caxias.css`) e a noite em `Night`; as estações são as do hemisfério sul e o inverno é de geada, sem neve; Yakushima em `yakushima/`: a cachoeira Senpiro-no-taki, com os contornos comuns e a paleta em `layout.ts`; a mata sai de `grove.ts` (copas pintadas numa grade e devolvidas em curvas de nível de luz) sobre o plano de `forestPlan.ts`, que não gera as copas tapadas pelo primeiro plano (`hidden`: mudou o tamanho dos arbustos de `Front`, reveja a lista); a laje em `granite*.ts`, a garganta em `gorge*.ts` e a água em `waterFlow.ts` (vazão por estação em `FLOW`); tudo é montado no primeiro desenho, não no import; a mata é perene, sem neve nem geada; e o Kinkaku-ji em `kinkakuji/`: medidas e paleta por estação em `layout.ts`, geradores de árvores em `trees.ts`, a raiz com o reflexo (mata e pavilhão em espelhos separados), o brilho do ouro na água em `Reflection.tsx` e uma parte por arquivo; a bancada `place.html` mostra o lugar `p` numa estação com `s`, um trecho com `vb`, esconde camadas da cena com `hide` e svgs inteiros com `layers`). `Drill` (`useDrill` + `DrillForm`: vocabulário, transcrição e kanjis; ao avançar de uma página corrigida, ela e as anteriores ficam travadas; com 5 respostas a página só avança corrigindo; corrigida, Repetir só volta se houve erro (refaz a página inteira, contando no contador como no original); só o `restartOn` recomeça a lista; os demais parâmetros mantêm a página e as páginas corrigidas e reembaralham as outras palavras, para a troca não servir de cola), `Battle` + `Dragon` (vocabulário e leitura de kanjis, só no cliente; repassa à criatura os itens corrigidos como `StudyCard` (texto, leitura, significado), genérico para outras modalidades, que o `WordDrill` monta com o lado japonês de cada palavra: o dragão tem 60% da lista em vida; cada acerto tira 1; cada erro devolve 1 a ele e custa 1 coração (20% da lista + 1, mínimo 3), então vencê-lo exige uns 80% de acertos; recomeça a cada rodada nova do `useDrill`; desenho naturalista em proporções de corpo (cabeça pequena na ponta de um pescoço longo, garupa e coxa cheias e cauda grossa na raiz, longa, afinando só no fim), com escamas, placas do ventre, cristas, chifres anelados e duas asas de ossos e nervuras (a de cá sobre o corpo, a de lá, mais escura, atrás dele), articuladas (braço, antebraço e quatro dedos) e que, num ciclo de 10/12/15 s por faixa, recolhem sobre o dorso, abrem passando um pouco do ponto e batem duas vezes (descida até abaixo do ombro, pontas atrasadas), com os ângulos das juntas seguindo uma curva contínua entre as poses-chave, antebraço e dedos atrasados em relação ao braço e uma respiração leve; as formas ficam uma vez nas defs e as duas asas as reutilizam com <use>, recolhidas e paradas na penúltima faixa (fraqueza) gerados por curvas (geometria comum às criaturas em `art.ts`); as patas são articuladas e musculosas (ombro ou quadril, cotovelo ou joelho, punho ou jarrete, dedos), as de cá sobre o corpo, com ombro e coxa saltando dele e o alto sumindo nele por máscara, as de lá atrás; ele caminha sem sair do lugar, em sequência lateral, com o chão (tracejado) correndo para trás na velocidade dos pés apoiados: a cada quadro o cotovelo é resolvido por cinemática inversa entre a raiz, que desce com o corpo, e o pé, apoiado e indo para trás ou no ar voltando à frente, e a pele é refeita dobrando nas juntas, enquanto escamas, dedos e garras acompanham cada osso; a cauda cai até o meio e levanta a ponta, numa cadeia de vértebras que abana em onda (de lado, em volta da vertical, e de altura), projetada de perfil (encurta ao virar), e vai duas vezes no desenho: atrás do corpo e, por cima de tudo, uma cópia que só aparece quando a ponta passa para o lado do aluno; na penúltima faixa ela pende até quase o chão e mal abana, e derrotado fica deitada no chão, estendida para trás; passos, cauda, asas e balanço do corpo são SMIL no mesmo relógio, gerados por faixa; na troca de faixa nada salta: um relógio por canal (`ClockContext`: passo, asa, fogo, chão e camadas do cenário) recomeça cada ciclo na mesma fase (ou, no fogo, no mesmo tempo) e, parado, guarda onde estava, cada parte vai em 0,8 s da pose que estava na tela à nova (`useSettle`), as inclinações (arrastar, deitar sobre os braços) e o encaixe do pescoço passam por transição CSS (`.dragon-glide`), a amplitude (`--amp`, registrada com `@property`) também, a investida da cabeça mantém a fase quando o `--cycle` muda, e o golpe reinicia a animação CSS sem remontar o corpo; o desenho se degrada por faixa de vida, 75/50/25/0% (garradas no flanco que se abrem em feridas e, a 25%, mostram as costelas, sangue, asas rasgadas e furadas, chifre quebrado, pele mais apagada), e o movimento parado (cabeça, passos, cauda, asas) perde amplitude e ritmo a cada faixa (`--amp`/`--cycle` no CSS, quadros do SMIL); a fumaça e a brasa do nariz têm ritmo fixo e só somem na derrota; de tempos em tempos a mandíbula abre e ele solta uma baforada de fogo (labareda em camadas, SMIL), a cada 5/8/12 s nas três primeiras faixas e nunca da penúltima em diante; na derrota (`.dead`) ele cai e fica deitado, patas da frente esticadas para a frente e as de trás encolhidas sob o corpo, como as de um gato deitado, cauda e cabeça no chão, de olho fechado, língua de fora e asas dobradas sobre o corpo; cada palavra pontua uma vez por rodada, então o Repetir não mexe na batalha; perder não bloqueia o estudo; `Dracolich` é o dragão morto-vivo: o mesmo `Dragon` com outra aparência (`DragonLook`: paletas, olho, fogo e brasa, asas podres desde o início (`rotWings`: a membrana recua das pontas dos dedos, que ficam só no osso, e vira farrapo furado), a faixa em que cada parte se solta e camadas extras no tronco, no pescoço, no alto das pernas, na cabeça, na mandíbula, por cima e no chão), nos mesmos movimentos, vadeando o rio de veneno de Náströnd, como Níðhöggr, o dragão que suga os mortos na Völuspá (nome mostrado ao lado de "Dracolich") (`Nastrond`, no slot `scene` do `DragonLook`, com as camadas de parallax do `Graveyard` (`Layer`): céu longe do sol, os montes Niðafjöll, a raiz de Yggdrasil roída, o salão tecido de espinhas de serpente com a porta para o norte e veneno pingando dos respiros, condenados com a água pela cintura, a margem com mortos amortalhados, costelas e corvos (mais a cada faixa), a névoa engrossando, e na frente o rio; a superfície translúcida (`Surface`) vai no slot `ground`, sobre os pés, e na derrota os corvos descem sobre a carcaça (`Carrion`)). Isca acima de 87,5%: o próprio `Dragon`, parado no primeiro quadro, descido sob a linha d'água (`.nastrond-sunk`), só com a cabeça fora do veneno e as asas recolhidas, com um morto boiando diante do focinho, moscas, bolhas, ondas e corvos pousados nele e no crânio. Ao sair dela os corvos voam, o morto é puxado para o fundo, o chão treme, o veneno incha num morro com espuma sobre o corpo e arrebenta em colunas, névoa e borrifos, duas ondas duplas quebram para os lados, anéis se abrem e a água escorre das costas (`Surge`) e o corpo sobe do rio abrindo as asas (2,4 s); só então ele é montado de novo para andar, do mesmo quadro. Curado de volta, afunda com as mesmas peças ao contrário (as ondas viram e fecham o rio sobre ele, colunas, bolhas estourando) e a isca volta: o morto boia de novo e os corvos voltam do alto e pousam. Já começa podre: a cabeça é o crânio de dragão à mostra (focinho em gancho estriado, crista de espinhos, dois pares de chifres para trás, órbita enorme, dentes cônicos, espinhos na quina da mandíbula, poros, costuras e rachaduras naturais, com os músculos da mordida, temporal e masseter, presos e apodrecendo até 75%, esticando junto com a boca na baforada, olho aceso no fundo da órbita, retalhos de couro e tiras de carne decomposta penduradas, também na mandíbula, que racha a partir de 50%), pele cinza-esverdeada manchada que escorre em fios de gosma, carne com as fibras musculares à mostra, buracos com os ossos (costelas, bacia, fêmur, úmero, vértebras do dorso e do pescoço, mandíbula; os mesmos desenhos do `BoneDragon`, no mesmo lugar, vindos de `Skeleton.tsx`) que crescem e se multiplicam a cada faixa (entre as costelas do flanco, sobre o fundo de mesentério, o pulmão no alto do peito, o estômago atrás dele, o fígado embaixo e as alças do intestino atrás, perto da bacia; a barriga se abre com o fígado e o coração; depois do talho só o pulmão fica); partes inteiras se soltam e ficam caídas no chão até o fim (asa de lá a 75%, cauda a 50% deixando o toco, asa de cá e pata de trás de lá a 25%; daí em diante anda só sobre as patas da frente, com o tronco inclinado sobre o ombro (`crawl` no `DragonLook`) e as de trás encolhidas; a 12,5% ele para, com o chão e o cenário parados, o peito deita sobre os braços, com o pescoço preso ao corpo, e a cabeça se solta e cai no chão diante dele, onde fica também na derrota (`slump` no `DragonLook`, fração da vida que passa `late` 2 ao tronco, ao pescoço e à camada de cima)), e num estágio extra a 62,5% (o `DragonLook` aceita `extraStage`, uma fração da vida que liga `extra` nas camadas do tronco, do chão e de cima) a barriga se rasga, alças de tripa ficam penduradas no talho balançando e os órgãos (duas voltas de tripa e um fio solto, fígado, estômago, coração, pulmão e rins) despencam dele girando, quicam e espirram no veneno, ficando boiando até o fim (as animações começam ao montar, com `beginElementAt`, porque o relógio do SMIL do desenho já passou do 0), e sangue verde escorre dos buracos, dos tocos e da boca, pingando no chão cada vez mais seguido, com pedaços de carne podre e couro caindo de tempos em tempos e a cada golpe do aluno (correm para trás com o chão; na derrota ficam poças verdes e pedaços em volta do corpo); `BoneDragon` é o dragão de ossos: o mesmo `Dragon` só de ossos (`bare` no `DragonLook`: sem pele, escamas, membrana, olho e chifres do dragão; as patas e a cauda recebem os ossos de `bone`, um por osso da pata ou vértebra, no grupo que o Dragon já move), com o crânio e a mandíbula do dracolich, chifres, vértebras do pescoço, do dorso e da cauda (duas por vértebra do Dragon, com o arco hemal e a lâmina na ponta), costelas dos dois lados, esterno, gastrálias, escápula, bacia (em `Skeleton.tsx`, com os construtores de osso e o `Ossa`, que o dracolich também usa), patas com cada osso articulado e as asas do Dragon só no osso, no cemitério, com o espírito verde entre as costelas (chama fantasma em gota que tremula e torce a ponta, com brilho difuso, chama clara dentro, núcleo branco, olhos fundos, fiapos girando e faíscas subindo, mais fraco a cada faixa) e baforada verde; acima de 87,5% da vida é a isca: só uma ossada espalhada no cemitério, parada e de olho apagado, com o espírito solto pairando sobre ela em forma de dragão de fumaça (serpente translúcida enrolada em S, de contorno ondulando por SMIL com crina em labaredas, fios e fiapos de fumaça, baforadas que sobem e incham em volta, névoa verde sobre a ossada, cabeça de chifres, olho aceso, boca entreaberta e bigodes, e a cauda sumindo nos ossos), para o aluno ver que ainda há o que derrotar, e ao sair dela o espírito encolhe para dentro dos ossos num clarão (`.spirit-dive`/`.spirit-flash`) e eles sobem do chão e se encaixam no esqueleto (a queda da derrota ao contrário, `.bone-rise`) antes de ele andar: o `Dragon` já fica montado, invisível sob a isca e com o relógio parado no primeiro quadro (`.bone-rising`), e cada osso sobe até onde está nele (as asas, abertas), então ao aparecer ele segue dali sem salto; cada osso é uma peça solta (parte em que vai, faixa em que cai): a cada faixa caem a ponta da cauda, as últimas costelas e gastrálias, os chifres e os dedos da mão de lá, que caem girando até deitar no chão e correm para trás com ele até sumir; a 17% os ossos das patas de trás caem e ficam no chão e ele para, inclinado sobre as patas da frente, com a cauda deitada, e a 8,5% o peito deita sobre os braços, com o pescoço preso ao corpo, e a cabeça se solta e cai no chão diante dele, onde fica também na derrota (`pinned` e `slump` no `DragonLook`); na derrota o corpo some e os ossos que restavam caem de onde estavam naquele instante (a posição real de cada um, lida no desenho) e ficam deitados no chão, com o olho apagado (`.bone-fall`/`.bone-slide` no `BoneDragon.css`, posições finais fora da animação); `Kitsune` é uma criatura alternativa com o mesmo contrato do `Dragon` (desenho naturalista com pelo, tufos e caudas gerados por curvas; perde caudas 9/7/5/3/1 e kitsunebi (labaredas com a forma animada por SMIL) por faixa e cai deitada, de olho fechado, na derrota; é a nogitsune da estrada de Inari (`InariRoad.tsx`: lua entre nuvens, casamento das raposas (raposas de pé levando lanternas, a noiva no kago) que se apaga a cada faixa, vila ao longe, arrozais com vaga-lumes, marco 稲荷道, senbon torii e raposas de pedra; derrotada, amanhece e a alma dela sobe num kitsunebi até o santuário); no ataque ela sopra kitsunebi e no golpe voam tufos de pelo; na isca uma rajada contrária (CSS, ciclo de 24 s) levanta as golas, ela segura o kimono fechado com a mão de lá e a ponta da cauda escapa da barra; acima de 87,5% da vida a isca é a moça da lanterna, de cabelo branco, kimono frouxo com decote e fenda, máscara de raposa de lado e a sombra de raposa na estrada; ao sair dela brotam orelhas e caudas, a máscara cai e a raposa surge da fumaça) e `Gashadokuro`, outra (esqueleto gigante, em proporções humanas, saindo de um buraco fixo na terra, com cada osso num grupo aninhado que gira na sua junta: vértebra por vértebra com costelas e esterno, escápula, úmero, ulna e rádio, mão e cada falange; sem sair do lugar, as mãos sobem e batem alternadas por cinemática inversa, abrindo os dedos no ar e apertando a garra no chão, o tronco ondula e a mandíbula bate os dentes em rajadas; osso com relevo anatômico (arco da sobrancelha, linha temporal, mastoide, coronoide, alvéolos, epicôndilos, olécrano, estiloides, oito ossos do carpo, cartilagem costal, esterno em manúbrio, corpo e xifoide, vértebras com disco e forame, crista do ílio) e líquen que se espalha por faixa; luz amarela nos olhos, fumaça subindo das costas (baforadas e fios) com rostos de almas que se desfazem e fogos-fátuos, que diminuem por faixa; raízes pendem das costelas e torrões caem do tórax; no golpe lascas voam do peito, no ataque a mandíbula escancara e sai um bafo de miasma; racha e, a cada faixa, mais ossos se soltam (costelas inteiras ou quebradas, dentes, falanges, processos espinhosos e a clavícula), somem do esqueleto e caem reto até o chão logo abaixo, onde ficam espalhados; na derrota a coluna quebra acima das lombares: o toco lascado fica em pé no buraco, atrás da borda de terra, e o resto do esqueleto cai estendido por cima da terra, com as costelas achatadas e o crânio solto do pescoço, que cai preso ao pescoço e, ao bater no chão, solta-se e rola até parar de topo, por uma queda SMIL disparada no efeito; acima de 87,5% da vida a isca são só ossos humanos espalhados no mato em volta do buraco, que ao sair dela voam para dentro dele antes de o esqueleto subir rompendo a terra; o cenário é o palácio em ruínas de Sōma da gravura de Kuniyoshi (`SomaPalace.tsx`: salão shinden com telhado de hiwadabuki furado, sudare rasgadas e parapeito quebrado, ala desabada com pedras de fundação, árvore morta com corvos, o Tsukuba ao fundo e a princesa Takiyasha lendo o encantamento com o sapo ao lado; a cada faixa a nuvem cobre a lua, uma sudare cai e o telhado abre mais; derrotado, amanhece, o rolo cai queimando, ela se ajoelha e os corvos voam)) e `Ryu`, outra (dragão japonês serpentino em 28 vértebras aninhadas, cada uma girando na sua junta, com tampa redonda que fecha a dobra e o filho desenhado por cima; uma onda corre da nuca à cauda pelo atraso por vértebra, e entre as faixas as juntas giram com transição até a pose nova, por isso os golpes usam Web Animations em vez de remontar o desenho; a mandíbula ruge, fechando quase de todo e abrindo cada vez menos por faixa (a mucosa avermelhada vai só do canto da boca até o último dente, em dois leques, um preso à cabeça e outro à mandíbula, que se encontram em qualquer abertura e somem atrás da outra peça com a boca fechada; na frente dela a boca fica aberta); patas articuladas (ombro, cotovelo, punho e duas falanges por dedo), cada junta balançando atrasada em relação à anterior, e a cadeia é montada em três camadas com as mesmas juntas (pernas de lá, corpo, pernas de cá), para nenhuma perna atravessar o corpo; voa entre nuvens com a pérola (tama) em chamas, chifres de cervo, juba, barbatanas e bigodes ondulando por SMIL; cortes, chifre quebrado, bigode cortado, barbatanas rasgadas e pérola rachada por faixa, voo baixo e olho semicerrado a 25%, e na derrota cai estendido no chão, com bigodes caídos e a pérola apagada ao lado; acima de 87,5% da vida a isca é a noite calma de maré cheia em Itsukushima, só a pérola (a joia da maré de Ryūjin) boiando com as ryūtō e ele dormindo no fundo, e ao sair dela ele sobe do mar numa tromba-d'água; voa sobre o mar de Itsukushima (`Itsukushima.tsx`: grande torii na água, santuário sobre estacas, monte Misen e pagode; tempestade com chuva, raios e ondas com garras de espuma que enfraquece por faixa, uma ryūtō apagando e a maré baixando a cada uma, raio no aluno no ataque; lanternas de pedra e cervos de Miyajima que fogem um por faixa, gozabune do Kangen-sai na isca, névoa no Misen e espuma nos pilares na tempestade; derrotado, amanhece, os cervos voltam, garças cruzam o céu, um kannushi purifica a praia com o ōnusa e ele fica no banco de areia da vazante ao pé do torii); raios entre as pontas da galhada, olho que brilha, pisca e aperta no golpe, bafo, pingos do ventre, contorno aceso pelo clarão, escamas, água e sangue voando no golpe, sopro de tempestade no ataque, carne à mostra onde as escamas caíram, poeira e vapor na queda; desenho pelas nove semelhanças (kyūji): galhada de cervo com anéis e roseta, escamas de carpa com brilho dourado em fileiras alternadas e linha lateral, ventre de concha, garras de águia com escudos nos dedos, palmas de tigre e orelha de boi, além do shakuboku na testa, que racha a 25%, e da gekirin na garganta, que no golpe acende e deixa o olho vermelho de raiva; a pérola é o hōju em gota, como na arte japonesa (não a esfera chinesa), com o halo de chamas e a garra de trás leva a kanju, a joia da vazante, que acende a cada faixa junto com a maré baixando e cai na areia na derrota; nuvens zuiun enroladas nas pernas, no corpo e na cauda, rosnado com gengiva e pupila em fenda no ataque, escamas caindo a cada faixa perdida, presa lascada e língua para fora ofegando; na isca ele dorme estendido no fundo, quase parado, sem nuvens e apagado sob a água com bolhas subindo, e as juntas o levam do fundo até o voo ao acordar), `ThunderDragon`, outra (dragão do trovão, o deus do monte Mimoro que o Nihon Shoki descreve como grande serpente trovejante: usa o corpo do `Ryu` (`Spine`, `RyuHead` e `RyuDefs`, com cores e enfeites trocados pelo contexto `RyuLook`, cujo id prefixa os gradientes para as duas criaturas não trocarem cores na mesma página): amarelo-ouro com listras de tigre do Raijin e, com anatomy 'thunder', as marcas dele no lugar das do Ryū: crista de raio em zigue-zague crepitando no dorso e na nuca, escamas de víbora com quilha, chifres de bode com anéis, sobrolho pesado, espinhos na bochecha, farpas no queixo, fosseta de víbora, língua que lambe, olho faiscante e cauda em raio; sem orelha de boi, shakuboku, gekirin, nuvens zuiun nem kanju; voa baixo sobre os arrozais; no ataque, anel de tambores raiko com mitsudomoe atrás da cabeça e raio da boca; voa sobre Asuka (`Asuka.tsx`: monte Miwa com o torii, Toyura-dera, Ikazuchi-no-oka com o estandarte vermelho de Sugaru, rio Asuka com as pedras de travessia e arrozais; na isca o entardecer abafado com a bigorna relampejando sem som, vaga-lumes, garças e o palanquim fechado com a luz do deus vazando, que estoura no despertar; tempestade com raios na colina e nos arrozais e o rio barrento, enfraquecendo por faixa; derrotado, tarde limpa com vapor dos arrozais, garças e libélulas); a 25% aparece a lápide de Sugaru (取雷栖軽之墓) e, derrotado, ele cai sobre ela e fica preso na fenda, como no Nihon Ryōiki), `BakeDanuki`, outra (tanuki metamorfo em pé, de pança redonda, máscara escura, folha da transformação na cabeça, kasa nas costas e tokkuri na pata; membros articulados (quadril, joelho e tornozelo; ombro, cotovelo e pulso): passeia de um lado a outro e vira, com os pés plantados a cada passo (ângulos das juntas calculados por cinemática inversa e tocados em SMIL num relógio único), enquanto toca a pança como tambor (hara-tsuzumi) e abana a cauda, cada vez mais devagar; a 25% para onde estava; o kanji da garrafa desvira junto com o corpo; arranhões, chapéu rasgado, garrafa rachada, sangue e folha murchando por faixa, olho semicerrado e orelhas baixas a 25%, com o kintama gigante (escroto de perfil que desce de baixo da pança e se esparrama no chão à frente das patas de trás, que balança na batida e incha no ataque), e na derrota dá a última batida, a transformação vira fumaça, a folha cai, a garrafa rola e ele tomba de barriga para cima com as patas no ar, tanuki-neiri; acima de 87,5% da vida a isca é a chaleira do Bunbuku chagama no fogareiro, que ao sair dela cria cabeça, pernas e cauda, salta e some na fumaça de onde ele surge; anda pelo jardim do Shōjō-ji ao luar (`Shojoji.tsx`: hondō, monge tocando shamisen, hagi, susuki e a orquestra de tanuki que foge a cada faixa; derrotado, o monge reza e surge o tanuki-zuka); pelagem com as franjas e os fios de `art.ts`), `Oni`, outra (brutamontes vermelho de tronco em V, de perfil, cabeça pequena para o corpo, pernas grossas e pés grandes, com peitoral saltado, abdômen em grade de gomos até o cinto e oblíquos marcados, com chifres e rosto raivoso: chifres grossos, o de cá nascendo na lateral da testa acima do olho, que sobem recuando e voltam a ponta para a frente, nascendo de um calo de pele, com anéis de crescimento (mais juntos na base) estreitando o contorno, brilho na frente, sombra atrás e ponta escura, e o quebrado termina numa fratura lascada de miolo claro; sobrancelha grossa em V com os pelos eriçados, olho âmbar estreito de pupila em fenda num fundo escuro, nariz largo franzido e boca escancarada num rugido, com fileira de dentes e presas de baixo subindo para fora do lábio; juba castanha em mechas (a camada grossa de baixo sai da nuca e fica atrás do corpo, aparecendo só além do contorno das costas; as de cima saem do crânio e voam para trás, contornadas), tanga de pele de tigre (listras em pinceladas, barra de pelo branco que balança, cauda listrada e corda torcida com o nó na frente), braceletes de ferro, pelos, veias e cicatrizes antigas, a luz das fogueiras na borda de trás do corpo e o kanabō apoiado no ombro (cabeça octogonal com faces de luz e sombra e veios da madeira, aros de ferro rebitados, tampa de ferro com espigão, espigões de duas faces nas bordas e cravos em pirâmide no meio, cabo de couro em espiral e pomo de ferro); caminha para a esquerda sem sair do lugar: pernas articuladas e musculosas (coxa com quadríceps e posteriores, joelho redondo com a borda da patela, canela com panturrilha, tornozelo marcado e pé grande de calcanhar alto com três dedos de duas falanges deitados no chão, com garras; coxa, canela e pé girando cada um na sua junta), braços musculosos (deltoide, bíceps, tríceps e antebraço saltando do contorno, com os sulcos entre eles), a mão esquerda (a de cá) fechada no cabo e vista pelo dorso (tendões, fileira de nós, dedos dobrando para trás do cabo e o polegar, do lado da palma, por trás do cabo, só com a base aparecendo; o cabo sai acima e abaixo, com pomo), e o braço direito, o de lá, balançando com a mão aberta e levemente virada para mostrar a palma, de dedos em três falanges aninhadas que abrem e fecham no ritmo do passo e o quadril descendo para o pé de apoio ficar no chão, enquanto o chão e as colinas rolam para trás na velocidade do passo, e as mechas ondulam ao vento com a forma animada; passos, braço, fundo e cabelo são SMIL no mesmo relógio, com passada mais curta e lenta por faixa; abaixo de 50% anda curvado (o tronco, a cabeça e os braços inclinam no quadril, a tanga com a bacia), arrastando o kanabō com o braço caído e a cabeça dele raspando o chão atrás, numa poeirinha que corre com o chão; abaixo de 25% para de andar e fica de quatro (o chão para; tronco deitado ofegando, joelhos no chão com as canelas e o peito do pé para trás, as duas mãos espalmadas no chão, a cabeça erguida para olhar à frente e o kanabō, que cai da mão ao chegar à faixa, largado à frente), sem mais bater; a cada 6/8/11 s nas três primeiras faixas e em todo ataque enquanto de pé para a caminhada (pausa o SMIL), ergue o braço pela frente e arma o kanabō atrás da cabeça, desce com o corpo inclinado sobre o pé da frente e crava a ponta no chão (ombro, cotovelo e punho giram cada um na sua junta, em CSS), com onda de choque, poeira, rachaduras e pedras voando, e volta à postura da faixa (curvado, endireita o corpo para o golpe); de quatro o ataque é só um tranco à frente; com movimento reduzido o SMIL fica pausado na pose; cortes, chifre quebrado, espigões arrancados, kanabō rachado, tanga rasgada e sangue por faixa, olho fechando a 25%, e na derrota, ainda de quatro, ergue-se de joelhos num último rugido, cambaleia e tomba de costas com as pernas dobrando (coxa, canela e pé giram em CSS a partir de `DEAD_LEGS`), quica, levanta poeira, faz o chão tremer e fica deitado de joelho dobrado e cabeça pendida; pisca, solta bafo no frio, ruge de queixo aberto no ataque (veias inchando, fagulhas na pancada), recua no golpe com sangue espirrando e as flechas do bando de Raikō (uma a mais por faixa) tremendo; ferido, sua, baba, a ponta do chifre cai girando e o kanabō arrastado risca o chão; cenário: o Ōeyama da lenda de Shuten-dōji (`Oeyama.tsx`, CSS `oeyama-*`), com a lua de fim de noite, o mar de nuvens, a trilha por onde sobe o bando de Raikō disfarçado de yamabushi (mais deles a cada faixa), a moça raptada lavando roupa no rio, cedros, a caverna com os portões de ferro (trancados de vida cheia, com a brasa vazando pela fresta; abrem-se girando no primeiro ponto perdido e o oni encara lá de dentro antes de sair), as fogueiras em cesto com o fogo em línguas de cinco camadas que baixam a cada faixa e os barris de saquê; o oni desce a trilha afastando-se da caverna: cada camada tem `data-depth` (fração da velocidade do chão) e o `Oni` a desloca num requestAnimationFrame que para junto com o SMIL; cristas, trilha, cedros, riacho, pedras, capim e sasa se repetem a cada largura (`Loop`, `data-period`) e a caverna e a moça passam uma vez e ficam para trás, apagando a luz das fogueiras nas costas (`--away`); o bando marcha junto, virado para a esquerda, e se vira para ele quando ele cai; derrotado, amanhece; acima de 87,5% é a isca: ele dorme bêbado na caverna, só os olhos e o bafo do ronco, com o kanabō encostado, e ao sair dela sai andando da caverna), `Face`, de `face/` (rosto feminino semirrealista em três quartos, com um nariz e um formato de cabeça por personagem, paleta própria e expressões como `calm`, `plea`, `fierce` e `shout`; pupila em fenda opcional; entra entre o cabelo de trás e a franja, com as expressões passageiras em cópias que aparecem por opacidade: dor no golpe, grito no ataque e as da isca), `YukiOnna`, outra (mulher das neves de kimono branco amarrado à moda dos mortos e cabelo negro comprido, no vau do rio do conto de Hearn numa noite de nevasca (`SnowPass`: lua e nuvens à deriva, três planos de serra nevada com pinheiral e névoa, o rio congelado com a balsa do barqueiro presa na outra margem, a cabana de sapê onde os lenhadores se abrigaram, com janela de treliça, pingentes, lenha, machados e pegadas, lanterna de pedra, dois jizō, pinheiros vergados de neve e uma árvore seca; a cada faixa as nuvens se abrem, os pingentes encolhem e pingam, a janela volta a brilhar, o gelo racha e abre água e a nevasca e o vento diminuem; na derrota amanhece, com o sol atrás da serra e os picos rosados; no golpe a neve cai dos galhos e no ataque uma rajada varre o chão), com o rosto do `Face` sob o cabelo liso repartido ao meio, íris âmbar na isca e azul-clara depois, e a expressão mudando com a situação: pedido aflito com lágrima na isca, desdém, raiva de dentes cerrados, exaustão ofegante com suor a 25% e olhos fechados na derrota, e por um instante dor de olhos apertados no golpe e grito no ataque; acima de 87,5% da vida é a isca: uma mulher perdida na neve, de pele quente, olhos castanhos, sombra rosada, sobrancelhas aflitas, lábios vermelhos e blush, kimono até o chão com sandálias de palha e pegadas atrás, tremendo de frio, piscando e oferecendo com as duas mãos, perto do corpo (o braço de cá dobrado, de manga encolhida; o braço de lá sai de sob o cabelo, desce na frente do obi e sobe na manga larga do kimono, que pende do antebraço no lugar da manga de lá caída, a mão apoiando a manta por baixo) o bebê enfaixado numa manta de kasuri índigo com faixa vermelha, de capuz, rosto deitado no sentido do corpo, olhos fechados, bochechas rosadas e a mãozinha para fora, num ciclo de 9 s; ao sair da isca ela se revela uma vez: o chão treme, a cor quente se desfaz, o bebê vira gelo e se estilhaça em cacos que ficam no chão, a saia se desfaz na névoa e ela sobe a flutuar; o cabelo (`hair/`) e, na isca, mangas e saia seguem a mesma rajada, e a barra do combate ondula por SMIL, ela sobe e desce, e o sopro gelado sai da boca entre cristais de neve e nevasca, que diminuem por faixa; no ataque, rajada de neve da mão; no golpe, lascas de gelo; espetos de gelo em volta tombam e se partem a cada faixa; rachaduras no braço, no rosto, na saia e no tronco, um conjunto a mais por faixa, que vertem água de degelo pelo fundo das marcas, pingando e empoçando no chão; o grampo de gelo e um farrapo da manga caem e ficam no chão a 50%, e a 25% um caco do rosto se solta mostrando o vazio gelado; olhos fechando, cabeça e braço caindo a 25%, e na derrota a saia se esparrama no chão, ela deita de bruços com o braço estendido e o cabelo, que desce pendurado e vai se deitando no chão à direita da cabeça conforme o toca e derrete numa poça larga que solta vapor; exporta a silhueta da figura, o cabelo em mechas e os quadros do SMIL), `Jorogumo`, outra (mulher de coque com kanzashi de ouro, rosto do `Face` com pinta e íris âmbar, expressão de desdém, raiva, exaustão e olhos fechados por faixa, e kimono negro-violeta bordado com teias de ouro, cujo quadril vira uma aranha-jorō de abdome amarelo listrado e oito patas, diante de uma teia dourada com orvalho e entre lírios-aranha, na cachoeira de Jōren ao entardecer (`JorenFalls`: lua, montanhas, a queda com fios de água correndo e névoa no poço, cedros com shimenawa e chão de musgo); os lírios pisoteados a cada faixa tombam murchos e ficam no chão com pétalas soltas; na forma de aranha os seios são 30% maiores que na isca; acima de 87,5% da vida é a isca, como a `TamamoNoMae`: humana, de kimono até o chão, sem aranha nem teia (só a sombra tem patas), chamando com a mão direita e abrindo a gola com a esquerda no mesmo ciclo de 24 s da Tamamo: cinco puxões com o seio balançando, a aba escorrega além da mão, ela se assusta, segura, cora e fecha os olhos virando o rosto, e se recompõe com piscadela e sorriso de canto; ao sair da isca ela se revela uma vez: a saia cai em fumaça, as patas se desdobram do quadril, o abdome incha e a teia se tece girando; reaproveita o tronco e as mangas da `YukiOnna`, e fora da isca a mão esquerda da `TamamoNoMae` sai da manga de lá e pousa sobre as patas; as patas tamborilam por SMIL, o tronco balança, o abdome pulsa e a mão chama; no ataque, fios de seda disparados da mão; no golpe, tufos de seda; a teia rasga e o ouro se apaga por faixa, com garradas e rachaduras no abdome, um conjunto a mais por faixa, que sangram hemolinfa azul-clara (hemocianina) pelo fundo das marcas, escorrendo pela casca, pingando da borda e empoçando no chão, patas quebradas (o resto da pata tomba em volta do pé e fica deitado no chão), manga rasgada, enfeites do cabelo caindo e olhos de aranha surgindo na testa a 25%, quando o obi se desata e cai e o kimono se abre da gola à barra, mostrando o vale entre os seios (que seguem marcados no tecido também na forma de aranha), o umbigo e, na emenda com a aranha, a pele que escurece em pintas até uma borda serrilhada de placas de quitina; na derrota todas as patas se partem, os pedaços tombam no chão, o corpo desaba com os tocos encolhidos e o tronco de mulher se solta da aranha e tomba de rosto no chão, as duas bordas rasgadas da cintura sangrando, com gotas escorrendo pela saia e uma poça e respingos no chão), `TamamoNoMae`, outra (no jardim de areia branca do Seiryōden, no banquete de lua de outono do imperador Toba (`ImperialGarden`: pavilhões ao fundo, kuretake atrás da cerca de bambu, kagaribi, susuki, o Seiryōden com guarda-corpo, pilares de hinoki, sudare, kichō, tōdai e lanternas de bronze), que acompanha a lenda: o vento apaga as luzes uma a uma conforme a vida cai e espalha folhas de bordo, o onmyōji a desmascara com altar e gohei, nuvens na lua e sudare rasgada a 50%, e as flechas dos caçadores de Nasu se cravam no chão a 25%, mais a cada golpe; derrotada, o palácio some e fica a planície vulcânica de Nasu, com o vapor de enxofre, os Senbon Jizō com cata-ventos e a placa da Sesshō-seki; os acertos viram ofuda com a palavra, que se mostram grandes com leitura e significado e ficam pregados no palácio, e os erros saem dela em kitsunebi com a palavra; cada virada da lenda mostra um rótulo N5 (月, 火, 風, 雲, 竹, 石); ao sair da isca ela se revela (clarão, caudas, orelhas, chamas); caudas, chamas, luzes, rachaduras, céu e cor mudam aos poucos dentro da faixa (`glide` em `art.ts`); golpes e ataques seguem a faixa (ofuda, flechas, flecha final; vento com folhas, rajada de kitsunebi, miasma, com a aura pulsando na cura); acima de 87,5% da vida é a isca: humana, sem orelhas, caudas nem chamas, com o kimono caído dos ombros, o colo à mostra e o alto dos seios desenhado no decote, e as mangas ainda vestidas a partir da borda do decote, que atravessa o meio do braço, com a mão do leque mais baixa, a mão esquerda puxando a gola cinco vezes, com os seios balançando a cada puxão, e na sexta a gola desliza devagar e fica caída por um segundo: ela arregala os olhos, olha para baixo, a segura, cora, se esconde atrás do leque e se recompõe com uma piscadela e um sorriso de canto, num ciclo de 24 s; abaixo disso se cobre e vira a dama da corte de jūnihitoe, com karaginu vermelho de flores douradas sobre kimono lavanda estampado, kasane de ouro, oliva e lavanda em faixas na gola, nas mangas e na barra, guizo dourado com borla, mo branco arrastando atrás, cabelo negro até o chão com mecha sobre o ombro e higanbana, rosto do `Face` de olhos castanhos, com desdém e raiva por faixa e olhos fechados na derrota, hagoromo que torce flutuando em volta, lua e estrelas ao fundo, hiōgi com cordões de seda, aberto e abanando acima de 75% e fechado na mão abaixo disso, orelhas e nove caudas douradas de ponta branca em lóbulos, e kitsunebi alaranjado; caudas, cabeça, leque e cordões balançam em CSS, cada vez menos por faixa; no ataque abana o leque e lança uma rajada de fogo; no golpe, tufos de pelo; perde caudas 9/7/5/3/1 e chamas, a cor do disfarce se apaga e a raposa aparece: os enfeites caem, o hagoromo e o céu se apagam e o rosto racha como porcelana a 75%, olhos dourados de pupila em fenda, marcas vermelhas, manga rasgada, a sombra da raposa ao fundo a 50%, presas, garras, orelhas para trás e um caco do rosto mostrando o pelo a 25%; na derrota some numa nuvem e vira a Sesshō-seki, a pedra partida com a corda sagrada e miasma, sobre as roupas caídas, com uma cauda e o leque fechado no chão), `EarthDragon`, outra (dragão da terra, quadrúpede de couraça de pedra, pintada em canvas: são 250 peças grandes por quadro, que em svg não chegam aos 60; o svg transparente por baixo dá o tamanho, o nome, o relógio e as marcas de som; em `monsters/earth/`, `pieces.bin` tem o desenho em svg de cada peça e `bones.json` os ossos, gerados por script, não editar à mão, baixados por `load.ts` antes de montar; `sprites.ts` os transforma em figuras uma vez por resolução, `gait.ts` são as medidas da marcha dela, `rig.ts` leva cada peça ao osso dela em 3D, `motion.ts` são os ataques e a queda, `damage.ts` o que cada um dos 16 degraus arranca, `world.ts` a simulação em passos fixos no relógio do svg, refeita pelo histórico quando ele volta, e `paint.ts` pinta; `detail/` é o acabamento de cada peça (rachas, dentes, fibra, músculo), pintado uma vez por cima dela ao preparar as figuras, e `detail/live.ts` o que se mexe a cada quadro, como língua e pálpebra; a caverna está em `scenes/cavern/`, em camadas de `layers.bin`, com `brush.ts` de pincéis comuns e a mesma divisão em `detail/`: `ETCHED` por camada, uma vez só, e `behind` e `before` por quadro, sempre em função do relógio), `WelshDragon`, outra (dragão vermelho de Gales, quadrúpede de asas abertas, também em canvas, mas em WebGL: 16 figuras inteiras que uma malha dobra sobre o esqueleto; o aluno é o dragão branco, que mergulha a cada acerto e é o mesmo corpo, pálido; em `monsters/welsh/`, `pieces.bin` tem o desenho das camadas, gerado por script, `bones.ts` o esqueleto, `mesh.ts` a malha e os pesos, `wounds.ts` as feridas, pintadas na folha em repouso para a malha as levar junto, `gl.ts` o pouco de WebGL, e `rig.ts`, `motion.ts`, `damage.ts`, `world.ts`, `sprites.ts` e `paint.ts` o mesmo papel que no da terra; o cenário, com a torre de Vortigern, a lagoa e a serra de Eryri, está em `scenes/emrys/`; o que os dois dragões em canvas dividem mora em `monsters/parts/`: `useStage.ts`, o palco no relógio do svg, `gait.ts`, a marcha em que o pé apoiado anda com o chão, `space.ts`, as contas em 3D, `sheet.ts`, as folhas, e `degrees.ts`, os 16 degraus de dano), `DemonicDragon`, outra (dragão demoníaco de pé, rugindo para o céu, que na rotina passa vinte segundos virado de lado, com chifres em meia-lua, asas abertas que emolduram o corpo, plastrão em V, garras abertas e a cauda enrolada ao lado, sobre fumaça e brasas; em `monsters/demon/`, as formas decalcadas da imagem original, o único desenho dele em qualquer pose, estão em `trace.ts`, separadas por parte do corpo e camada de cor (gerado por script, não editar à mão), e vestem um esqueleto em 3D: `volume.ts` dá a profundidade da cabeça e dos chifres, que se curvam pela própria espinha (`curled`), `skeleton.ts` tem os ossos, a cinemática dos braços e das pernas, os dedos, o giro do corpo sobre os pés (`yaw`) e a virada de 90 graus (`side`, de 0 a 1), em que o peito gira muito mais do que a pelve; o que ela mostra e o desenho não tem é feito com peças do próprio desenho: `torso.ts` (o tronco como corpo sólido, com as placas cortadas ao meio), `flank.ts` (escamas do flanco e das costas), `throat.ts` (a garganta de perfil), `tresses.ts` (as mechas da nuca), `arm.ts` (antebraço e mão de cá em volume, enquanto trocam de rumo) e `detail/knuckles.ts` (as costas dessa mão); `skin.ts` dá profundidade a cada ponto e o prende aos ossos mais próximos; `wing.ts` estica a membrana entre as nervuras e `tail.ts` varre a cauda ao longo da espinha, como um tubo em que o pintado desliza em volta e o contorno guarda a grossura; `space.ts` é a câmera; `motion.ts` é o movimento, função do relógio do svg (rotina de 32 s, três ataques que se revezam, golpe e queda), com um limite de quanto cabeça e tronco saem da pose do desenho (`HOLD`), que só a queda ultrapassa; `look.ts` ilumina escama por escama; `neck.ts` é o tubo preto que liga a cabeça ao corpo, e a nuca dele e as mechas de `flames.ts`, que o desenho não tem, só aparecem na queda; `eye.ts` é o olho, com pálpebra; `fire.ts` é o jato, as brasas e o rastro das garras; `rig.ts` junta tudo a cada quadro nos traços marcados com `data-r`, criados vazios em `Body.tsx`; em `detail/` ficam as miudezas desenhadas por cima do original, em coordenadas do viewBox, que o rig prende aos ossos (`pen.ts` tem as ferramentas e as tintas; cada parte com cada tinta vira um traço só): `relief.ts` e `claws.ts` o relevo, `veins.ts` a lava, `mouth.ts` a boca, `membrane.ts` as asas, `lash.ts` a cauda e `wounds.ts` as feridas, uma por doze avos de vida, abertas e fechadas por `wounds.ts`, na pasta de cima; `clock.ts` lê o relógio do svg, que no Firefox só anda se houver uma animação SMIL nele (há uma, mínima, em `DemonicDragon.tsx`); as faixas de dano entram contínuas por `wear`), `Zirnitra`, outra (o dragão demoníaco no corpo do `Dragon`, como o vermelho e o dracolich: o dragão negro da feitiçaria dos vendos, dos ídolos de Prillwitz, com pele negra arroxeada, membrana cor de sangue e fogo violeta; por cima, chifres de carneiro em espiral, chifre no focinho, espinhos na sobrancelha, na bochecha e no queixo, fendas de fogo infernal geradas por `cracks`, as runas ᛉᛁᚱᚾᛁᛏᚱᚨ acesas no flanco, rasgos que escorrem icor e espinhos nas patas; 24 degraus (`stepOf`, `lookOf(n)`, como o cibernético): andando, cada degrau abre um rasgo, apaga uma runa do nome ou quebra um espinho, o chifre menor do focinho ou a ponta do chifre de carneiro, e a bruxaria esfria; cada golpe estoura faíscas e cada ataque acende o círculo de runas no chão; cenário `Rethra.tsx`, o santuário dos rédaros de Thietmar (templo sobre chifres, paliçada com torres, lago com o javali agourento, ídolos, crânios de auroque, lanças da sorte, fogueiras que trocam de laranja para violeta e aurora na derrota); a isca (degraus 0 a 2) é ele como ídolo de bronze com verdete erguido sobre o altar de pedra com o nome entalhado, entre braseiros, sacerdotes, velas e oferendas, em três fases: intacto; o bronze racha e vaza violeta, as chamas mudam de cor e os sacerdotes recuam; o bronze descasca, o olho abre, as runas e o círculo diante do altar acendem e os sacerdotes fogem; ao acordar ele salta do altar, que se despedaça, e o bronze escurece até a pele), `Abaddon`, outra (o dragão caído no corpo do `Dragon`: Abadom, a estrela que cai com a chave do abismo e reina sobre os gafanhotos (Ap 9), o serafim que em hebraico tem o nome da serpente ardente, preso no Cocito de Dante, com as lanças partidas da guerra no céu cravadas no dorso, as ootecas do enxame no flanco, os respiros de fumaça na nuca e a fornalha acesa na garganta, que saem ou fecham na subida, e, no Eunoé, um lírio de ouro no lugar da chave; começa negro, sanguinário, com a coroa de sete chifres que foi a auréola, crânios pendurados nos espinhos, presas em sangue, a chave marcada a fogo no flanco e a nuvem de gafanhotos, e vai virando o dragão branco e emplumado do alto; 28 degraus (`stepOf`, `lookOf(n)`, `PATH` do cenário): cada degrau quebra um chifre, arrebenta uma corrente, abre uma rachadura de luz na casca negra, lava o sangue, grava ou apaga um dos sete P da testa (o nome do pecado sobe do P), deixa cinza, queima a casca no muro de fogo e devolve plumas, auréola, a estrela da manhã e as outras duas pares de asas; `Moments` faz o que acontece ao chegar a cada degrau (o chifre que cai, a fumaça da ira, o vapor, as gotas do Lete) e `Trail` deixa pegadas de sangue, água, cinza ou flores; `wingBand` no `DragonLook` mantém as asas do serafim abertas até o fim; derrotado prostra-se como os anjos diante do trono (Ap 7:11), com as seis asas de Isaías (o par de cima passa para a cabeça e cobre o rosto), diante da chave e da corrente de ouro (Ap 20:1), da coroa de chifres lançada (Ap 4:10) e do poço selado (Ap 20:3); cada degrau marca a volta no corpo (nome Abadom/Apoliom queimado no pescoço, reflexo de serafim no gelo e no Lete, espinhos do canto da boca como os do Zirnitra, comissura da boca como a do dragão do vento (`MouthCorner`: bochecha e membrana da comissura comuns aos dragões; o vermelho a liga pelo `DragonLook.mouth`, sob os espinhos), em carne viva com fios de sangue no abismo e em brasa no fogo, ferrão de escorpião, pedra da soberba, olhos costurados na inveja, brasa nos lábios no fogo, Is 6:6-7, olhos nas penas e rodas de Ezequiel na glória) e cada ataque muda com a região; cenário `Purgatorio.tsx`, o caminho da Comédia por região (Cocito com os gigantes, natural burella (o vão aberto pela queda dele, rocha em blocos com a borda acesa pelo lado da luz, os sulcos das garras, os degraus num esporão, o céu com o mar e o monte pelo buraco, penas de pedra que acendem a cada degrau, o riacho, morcegos fugindo e os poetas subindo até as estrelas), praia com Catão, o monte em cornijas com a floresta no cume, a nau afundada de Ulisses, Virgílio lavando o rosto de Dante, os anjos verdes do vale, o sol nascendo, o barco do anjo, o rebanho dos excomungados e Manfredo, porta de bronze numa fenda do paredão, com os três degraus, o limiar de diamante, o anjo de asas abertas tocando com a espada a testa de Dante, o canto e a poeira dos gonzos, Lúcia e a águia no céu, as sete cornijas com o castigo de cada pecado (paredão em estratos, relevos de mármore com fundo, soberbos dobrados sob pedras, invejosos de cilício com as pálpebras costuradas e lágrimas de sangue, vultos na fumaça da ira, a corrida da preguiça sob a lua vermelha, avaros de bruços atados, famintos em pele e osso sob a árvore invertida), Paraíso Terrestre (floresta em camadas com raios de luz e folhas na brisa, prado florido, anciãos coroados de lírios, candelabros e grifo maiores) com Lete, Eunoé e a procissão, o paredão das cornijas com contrafortes, blocos, arbustos e raízes, a fumaça da ira em rolos com Dante guiado por Virgílio, o muro de fogo com brasas e almas escuras contra o clarão, a subida pelas esferas (Via Láctea, cascas cristalinas, cruz de almas em Marte, Saturno e a escada, a curva da Terra com o monte entre nuvens) e o Empíreo com a rosa de pétalas e almas sentadas e os nove círculos); o fundo do Cocito, do degrau 0 ao fim do abismo, também fica em `Cocytus.tsx` (`CocitoDepths`): os anéis do funil com as fornalhas de Dite, o Flegetonte congelado com almas dentro, os gigantes, a borda do poço com rostos no gelo, pingentes de sangue e um pendurado, o campo de mil cabeças roxas, cabeças gritando, batendo os dentes e de viseira de lágrimas, mãos, ossos, Bocca degli Abati e rostos colados sob o chão; a isca (degraus 0 a 2, `Cocytus.tsx`) é ele preso até o peito no gelo, com cadáveres articulados no gelo (em pé, contorcidos, encolhidos, em arco ou caindo, com costelas e feridas; todos os mortos do Cocito usam o mesmo rosto de cadáver, `DeadFace`, que varia olhos, boca e cabelo), rostos e palmas espremidos na face do gelo, o último fôlego preso em bolhas, um rosto de olho aberto, a multidão empilhada sem fundo, ossos esmagados sob o peito, braços rompendo o gelo com os dedos necrosados, a baba de sangue congelada em colunas dos queixos até o gelo e o sangue dele descendo para dentro em nuvens, roendo um traidor, com Dante e Virgílio na escala de gente da beira (48 de altura; as cabeças e os braços da beira seguem a mesma medida), que ao acordar atravessam o gelo e descem pela pata dianteira dele e a chave presa no gelo, em três fases: congelado; o gelo racha em vermelho e o olho abre; em brasa, o gelo se ergue em blocos; ao acordar o gelo estoura em estilhaços), `AncientDragon`, outra (dragão ancestral, sem lenda: o corpo do `Dragon` com dois pescoços a mais pelo `DragonLook.necks` (o de lá com a segunda cabeça, o do meio recortado no toco cauterizado com a vértebra partida, colado à nuca do de lá por pontes de pedra, de onde ainda saltam raios; cada pescoço balança, acena e investe fora de fase com os outros por `sway`, `lag` e `lunge`), pele de pedra gasta em crostas com líquen, fendas de raio carmesim, coroa de chifres longos varrendo para trás no lugar dos chifres do `Dragon` (`hornless`) e barba de fios de pedra em cada cabeça; 24 degraus, cada um derrubando uma crosta, abrindo um rasgo, rasgando a asa ou quebrando uma ponta ou um tentáculo (cada cabeça no seu degrau), com o toco reabrindo no 12; a isca é o ovo de pedra que as asas fechadas formam, flutuando (punhos no alto com os polegares cruzados, dedos em leque, borda recortada da membrana e a cauda aninhando a base), sobre um altar de runas que acendem enquanto a tempestade se arma, que racha em vermelho e depois entreabre a emenda mostrando o olho, e estoura em lascas ao acordar; cenário `SkyRuins.tsx`, ruínas sobre um mar de nuvens ao pôr do sol, com o anel colossal de um portal ao longe, ilhas flutuantes com templos, colunata, arco caído e guardiões sem cabeça com a espada fincada, e a tempestade com raios carmesim que escurece com o dano e se abre na derrota), `HoneOnna`, outra (a Otsuyu do Botan Dōrō de Enchō: na isca a moça de furisode de flores de outono, shimada com pente, kōgai e kanzashi de peônia, hakoseko no peito e kaiken no obi, que vem com a lanterna de peônia, deixa a gola escorregar do ombro (sem censura o seio de cá fica à mostra; censurada só o juban desce) e chama o aluno, enquanto a sombra no shōji a denuncia; fora da isca o rosto rasga sobre o crânio, o peito se abre nas costelas, as mãos e os pés viram osso, a saia rasga sobre as pernas, o cabelo solta e a lanterna arde em fogo-fátuo, com terra da cova, geada, moedas do Sanzu, mofo e (sem censura) carne viva, larvas, moscas e minhoca; derrotada desaba num monte de ossos e seda de onde a alma sobe em paz; o cenário é `Nezu`, o jardim do Shinzaburō em Nezu na noite de Obon, com a casa de shōji e as ofuda, o altar, o mukaebi, a criada Oyone, o cemitério de Yanaka na encosta e o amanhecer com o sino; rating `scenes`), `NureOnna`, outra (a mulher molhada do litoral de Iwami: cabeça e tronco de mulher nua, com o rosto do `Face` e os seios desenhados como os da `Jorogumo`, sobre o corpo de uma serpente enorme em espiral (tubo Catmull-Rom com ventre de placas, dorso de escamas e manchas, cracas e algas), cabelo negro comprido sempre encharcado, pingando, com algas e mechas grudadas na pele, em Tatami-ga-ura numa noite de chuva (`IwamiShore`: plataforma de rocha em placas com as concreções redondas e poças de maré, cabo com pinheiros, rochedo com torii e shimenawa, fogos dos barcos de lula no horizonte, o barco do pescador com a lanterna e a capa de palha, caranguejos e respingos da chuva); acima de 87,5% da vida é a isca: na poça com a água pela cintura, lavando o cabelo (o braço mergulha a mão e despeja a água no ombro, em SMIL), de olhos fechados, depois pedindo com o olhar e sorrindo de canto, com o reflexo na água e a sombra da serpente embaixo, e o bebê enrolado na rocha, como na lenda em que ela pede ao pescador que o segure; ao sair da isca a água estoura, ela sobe sobre a espiral, os olhos viram fenda, o bebê vira pedra e o ushi-oni começa a subir do mar, mais perto a cada faixa; ao voltar para a isca ela afunda na poça; toda troca de faixa anima (perdendo, uma onda quebra sobre ela; curada por um erro, a maré sobe em volta); a cada faixa somam-se feridas que sangram na serpente, as escamas sobem pela pele, o pente cai, o flanco é arranhado e os dedos ganham membrana e garras (≤50%), as placas do ventre sobem pela barriga, o cabelo gruda no rosto e a cabeça pende (≤25%), os fogos do horizonte se apagam, a lanterna se apaga e a chuva diminui; no ataque a língua comprida da lenda lambe o aluno, cai um raio e a cauda chicoteia; derrotada, o tronco tomba de rosto na rocha, a serpente se estica e o cabelo molhado se esparrama, a chuva para, amanhece e o ushi-oni afunda), `CyberDragon`, outro (o dragão cibernético: o `Dragon` só de ossos, como o dragão de ossos, com cada peça presa à parte que a leva e caindo de onde está, mas em duas camadas: a armadura de liga escura com neon ciano (elmo, focinho, face, crista e chifres em lâmina, colares do pescoço, peito com escotilha, flanco em placas encavaladas que seguem o contorno `TORSO` do Dragon, ventre, anca, barbatanas, ombreira e placa da anca em lâminas, placas das patas, mangas e espinhos da cauda, asa blindada pela pele `wing` do `DragonLook`) sobre o corpo cromado (crânio com visor, presas, mandíbula com pistão, vértebras mecânicas, costelas, pistões, cabos, mangueira, bacia sextavada, servos, vigas e garras, elos da cauda, varetas da asa, e a eletrônica: barramento de dados e relés no pescoço e, dentro do esqueleto, reator, placa de circuito, capacitores, bateria que esvazia com o dano, bobina, bomba hidráulica, dois motores e o chicote de fios, cada um caindo sozinho); em vinte degraus de dano (cinco por faixa), depois da isca (degrau 0, que o primeiro golpe acorda) e de um degrau inteiro, a armadura cai do 2 ao 11, estourando em clarões, com o neon morrendo e faíscas espirrando de onde ela saiu, e o corpo do 12 ao 19 (olho e reator ficam vermelhos, a asa vira energia e some, a asa de lá se solta a 25%, as patas de trás caem a 15% e a cabeça a 5%); a pilha parada cresce peça a peça; derrotado, desmonta no chão; caminha pela zona industrial de Keihin à noite (`Keihin`: refinarias, chaminés, flare, esferas, canal, tanques, tubovia, placas 高圧ガス/火気厳禁/危険/立入禁止, cerca, transformador, concreto molhado e chuva; o alarme, o vapor e o fogo crescem por faixa); no degrau 0 (vida acima de 95%) é a isca: inteiro, desligado e deitado na doca de manutenção (desenho de baixo `Dock`, com o console 充電中; deitado na pose da derrota, pela opção `rest` do `DragonLook`), de neon, olho e reator apagados, com os cabos de carga no pescoço, na cernelha e na escotilha do peito; o primeiro golpe o liga: o console mostra 起動, a carga corre pelos cabos, o reator acende, o neon desperta, os plugues saltam, a talha recolhe os cabos, ele se levanta (as patas e a cauda passam à pose de andar pelo próprio Dragon) com o olho acendendo, e só então anda), `SteamDragon`, outro (o dragão a vapor de latão de Tanaka Hisashige, montado como o cibernético com as peças de `Mech`, o módulo que os dois usam: `pieceKit` com a pilha e o estouro de cada peça, as formas de placa e lâmina, os cilindros das patas e os dedos que giram na base; o latão rebitado (elmo, focinho, visor, colares, escamas do dorso, flanco, peito, anca, placas das patas, mangas e pá da cauda, lona da asa que rasga, queima e cai em farrapos) cobre a máquina (caldeira deitada com fornalha, manômetro, visor de nível, válvula de segurança, chaminés e domo, a máquina de cilindro, cruzeta, biela e manivela que move o trem de engrenagens até o tambor da mola real e, por um eixo, o regulador de Watt, que fecha o registro pela haste; o tambor toca o pinhão da raiz da cauda, cuja corrente corre sobre as rodas dentadas de cada junta e para quando ele cai; no joelho e no cotovelo, a engrenagem presa à canela gira com a passada o pinhão da válvula de passo na coxa (SMIL no relógio das patas); a coroa de foco da lente com o pinhão, a catraca do cilindro do pescoço, a chave de corda, canos de cobre, cilindros de vapor nas patas e no pescoço, lanterna vermelha, farol e apitos); em 24 degraus o latão cai primeiro e a máquina falha em cadeia: a válvula vaza, a pressão cai, a fornalha apaga, as patas de trás desabam, o pescoço tomba e a cabeça vai ao chão; derrotado, fica a pilha de latão e ferro sobre a poça de óleo e as brasas; caminha por Ginza no começo de Meiji (`Ginza`: calçada de tijolos, meio-fio de granito e sarjeta com grelhas, névoa no pé do horizonte e, na isca, guirlandas de lanternas da exposição entre os lampiões), e nos degraus 0 a 2 a isca (`Clock`) é ele mesmo, do tamanho dele, dobrado na forma do relógio de mil anos e agachado como uma esfinge: as asas fechadas são as faces de lado da caixa (os mostradores dos signos e da lua na lona), o flanco é a face da frente com o relógio ocidental, o planetário fica no dorso, a chave de corda nas costas, a cabeça dorme sobre as patas e a cauda se enrola no pé; ao acordar as asas se abrem e a cabeça se ergue (`steam-unfold`) antes de o latão estourar; ele fica exposto diante da oficina num estrado de feltro vermelho com a cortina de listras vermelhas e brancas, o estandarte e duas lanternas de papel; o povo da rua (`Onlookers`, de `Ginza`) é desenhado pela isca, por cima do estrado, porque fica na frente dele, e reage a cada fase (balança e olha em volta, aponta o relógio, recua tremendo de braços erguidos com os cavalos empinando), com os riquixás passando; quem está perto vem vestido e iluminado (`Figure` com `dress`), cada um com um papel (`Act`: a mãe com a filha, o velho de bengala, o cavalheiro de relógio de bolso, o fotógrafo de tripé, a moça com o bebê nas costas)), `CosmicDragon`, outro (o Cthulhu de Lovecraft como polvo-dragão sobre o `Dragon`: cabeça de polvo com o manto que respira e o rosto de tentáculos articulados, cada segmento girando na junta e rebrotando quatro degraus depois de cortado; as feridas abrem para o vazio estrelado, a membrana das asas é uma janela para o céu e o icor muda de verde a violeta e a branco, cor que divide com o cenário; 24 degraus, cada um com uma ferida nova; na isca é o ídolo verde-negro do culto num pântano da Louisiana (`Bayou`), com o anel de fogueiras, os cultistas e a polícia; ao acordar o ídolo estoura, o sonho rasga e o corpo escorre do lugar dele; o cenário é `Rlyeh`, a cidade que sobe do Pacífico Sul e afunda junto com ele, com o alinhamento de estrelas que se desfaz, a tumba, o ângulo impossível e o iate Alert), `ColourDragon`, outro (a Cor que caiu do céu, de Lovecraft, sobre o `Dragon`: a Cor vestida com a casca cinzenta do que ela secou, em placas de casca de árvore com as frestas acesas, galhada de chifres, gravetos no dorso e asas de película furta-cor; a Cor passa de sem nome a febril e a pálida, tons que divide com o cenário; 24 degraus, cada um com uma ferida nova (fendas, ocos com glóbulos, o peito aberto no coração, flores erradas com os bichos em volta, a asa de lá e a cauda que caem, o ninho velho da galhada); os ataques alternam entre sugar o verde do chão e o olhar que derruba os passarinhos; na isca é o meteorito no quintal dos Gardner em junho de 1882 (`Meteorite`), com os professores da Miskatonic, o espectroscópio, Nahum e a família, em três fases (pôr do sol, noite com o glóbulo, tempestade de raios); ao acordar a pedra estoura, a Cor corre até o poço e ele sobe dele; derrotado, a Cor volta ao céu numa coluna e a casca vira um monte de cinza; o cenário é `Gardner`, a fazenda que seca junto, com a casa, o poço, o celeiro, o pomar, os bichos e os homens do Ammi), `Nekomata`, outra (a gata velha da loja de shoyu Mizumoto-ya na lenda do Odoriba de Totsuka, de pé com as duas caudas (SMIL), dançando o neko-odori com o tenugui do patrão na cabeça e deixando pegadas no orvalho; o desenho mora em `neko/`, uma parte do corpo por arquivo, com o pelo do gerador da kitsune (`fur.ts`) e o objeto de cada golpe montado só nele; cenário `Odoriba`, em `odoriba/` (o parado vai em `Still` e o que se mexe, em componente à parte; cada faixa muda a cena, com janelas acendendo, coruja, vendedor de soba, vigia no sino, vizinhos e gatos fugindo da roda e deixando o tenugui, e o amanhecer traz galo, corvos, viajante, orvalho e Fuji rosado); na isca, a sombra dela no shōji, recortada ao papel entre o noren e o peitoril, conta a lenda em sete poses (lambe o óleo do andon, afia as unhas, lava a cara, escuta a amiga cujos olhos brilham lá fora, puxa o tenugui do cabide, dança com ele e sai nas quatro patas), com a mariposa rondando a chama; ao sair dela, rasga o papel e o tenugui voa do varal para a cabeça dela; golpes e ataques alternam pelo id do evento (`variant`, classes `v0` a `v3`): água da concha, vassoura do patrão, tamanco do aprendiz (deixa o galo) e ōnusa do sacerdote (deixa o ofuda); patada com chiado, bote com miado, espectro do bakeneko à Kuniyoshi e chicote do tenugui; cada ponto de vida (`lost`) baixa a dança, as orelhas, os bigodes e as pálpebras, escorrega o pano e acrescenta feridas (`Scars`); anatomia de gata velha (melanose da íris, focinho grisalho, tártaro, incisivo perdido, nós de pelo na lombar, coxins dos bigodes, bolsa de Henry, almofada e bigodes do carpo, ergô, bolsa primordial, papilas da língua); pupilas e luz da loja acompanham o passeio (SMIL); derrotada, cai de costas com a alma (hitodama) saindo e o corpo fumegando no frio do amanhecer; rating `free`), `Kasha`, outra (o gato velho em chamas que rouba o morto do funeral, cenário `Nobeokuri`: o cortejo fúnebre completo (estandarte, acólito com pratos, monge de kesa, juzu e hossu, lanterna branca, herdeiro com ihai e zen-no-tsuna, carregadores com o hayaoke sob o tengai, parentes de branco) parado na tempestade entre o cemitério (sotoba, gorintō, lápides, muenbotoke, rokujizō, cova nova com shikabana, fogos-fátuos) e o hondō (kujira-maku, chōchin, gongo, altar, incensário, kusari-doi), com torre do sino, salgueiro e pagode; na isca, o gato preto sobre o caixão e o gato e o carro de fogo na nuvem negra; ao sair dela, o raio no caixão e o gato que cresce em chamas; o caixão no ar desce a cada faixa enquanto o cortejo foge largando o que carregava, a chuva enche a cova e o vento destrói o templo; derrotado, o monge joga o kesa sobre o kasha, o sino toca e o caixão volta inteiro ao chão; corpo com as pernas, patas e o passeio do `Nue`, juba de fogo de raiz azul que encolhe por faixa (`--fire`) e apaga uma chama por ponto perdido, roda do carro de fogo (火車) no rugido, marcas acumuladas por ponto de vida (corpo, cara, pernas, bigodes, orelha), golpes alternando katsu e mantra (classe `sutra`) em lugares diferentes, flehmen farejando o morto; braço do morto no caixão aberto é `sensitive`, rating `scenes`), `Nue`, outra (quimera do Heike monogatari no pátio do palácio à noite, cenário `Seiryoden` com a lua cheia entre fiapos de nuvem, a nuvem negra do conto de borda acesa pelo luar e relâmpagos, as colinas de Higashiyama com um pagode, pinheiros atrás do muro, o salão sobre pilotis (telhado de casca de hinoki em irimoya com beiral curvo, varanda com balaustrada, escada central, vigas brancas, persianas de bambu acesas por dentro e lanternas de bronze nos beirais), corredores cobertos de treliça, a cerejeira em cachos soltando pétalas ao vento e a tangerineira de folhagem miúda e frutos, fogueiras de vigia de chama em camadas soltando faíscas, névoa rente ao chão e areia branca rastelada com pétalas caídas; os elementos do conto: o imperador doente deitado atrás da persiana central (silhueta parada que some com a luz no ataque, a dama ajoelhada; curado, senta de chapéu e ela se prostra), ofuda nos pilares que tremem no ataque e queimam por faixa, gohei na escada, o sino do templo na hora do boi, e o jardim que murcha por faixa (flores e folhas escurecem e caem, frutos apodrecem); acima de 87,5% da vida é a isca, só com esses elementos a nuvem negra com a forma dele nos relâmpagos e os olhos e um fio de fumaça descendo dela ao telhado, e ao cair abaixo disso um clarão traz o Nue e a nuvem se desfaz (na luta, a nuvem é a fumaça que ele traz); derrotado, ele é selado no utsubo-bune, tronco oco amarrado com ofuda, com a ponta da serpente para fora: cara de macaco-japonês (rosto vermelho num colar de pelo cinza, barba clara, crista e bochecha que se estufa no grito), corpo de tanuki com a sela escura nos ombros e pelos-guarda de ponta preta, patas de tigre listradas e cauda de serpente (mamushi) com cabeça de víbora; quatro pernas de gato de juntas sempre dobradas, como o tigre que se esgueira (o corpo e a cabeça, menor e mais baixa, na altura dos ombros, ficam `LIFT` px acima do desenho, só o bastante para não parecer boneco cabeçudo nem cavalo de pernas retas), articuladas por cinemática inversa (cotovelo atrás na da frente; na de trás, jarrete alto logo abaixo da coxa e metatarso comprido em diagonal; coxa e espádua são o segmento de cima da perna e, presas ao corpo, inclinam e esticam (skewX e escala vertical no SMIL, e no CSS da patada) para a barra acompanhar o cotovelo ou jarrete, seguindo de pé a silhueta da garupa e do peito, com o pelo do tanuki caindo por cima (o alto passa por baixo do corpo e um recorte parado corta o que sairia acima dele; as de lá, deslocadas para trás, num recorte que desce pela curva da garupa, para a coxa encostar no corpo) e a canela saindo de baixo de uma barra de pelo; antebraço e canela afinam em curva até o pulso, bem mais fino que a pata), cada pata uma luva baixa com quatro dedos em lobos redondos, separados por um vinco e com um tufo de pelo entre eles, que dobram juntos (a da frente com esporão), almofadas e garras recolhidas que saem uma a uma no ataque, num passeio de tigre com os pés plantados e poeira em cada pisada (SMIL): a pata descola pelo calcanhar girando sobre a base dos dedos e pousa pela ponta, baixando o calcanhar depois; no ar ela pende do pulso com os dedos encolhidos, e eles se erguem ao sair do chão; parado, ergue a pata da frente e abre os dedos; a serpente ondula sozinha em quadros SMIL, dá linguadas, sibila e espia; o macaco olha em volta, pisca, arreganha os dentes e solta bafo no frio, no meio da nuvem negra, fumaça que brota em volta dele (cada bolo nasce onde ele está, fica ali sem seguir o passo, cresce, sobe e some; atrás densa, na frente rala; SMIL calculado do passeio, com a borda fervendo por um filtro de ruído) e relâmpagos correndo por dentro, e um miasma rente ao chão; o ataque alterna o bote da serpente (com veneno e o raio da nuvem que queima a areia) e o pulo com patada que risca a areia, com o pelo eriçado, o grito e o olhar no aluno; no golpe, uma flecha assobiadora crava no flanco com um clarão, voam tufos de pelo e escamas, o macaco range os dentes e a serpente recua; arranhões no flanco, no rosto e na serpente, sangue, falhas no pelo, orelha rasgada, a flecha de Yorimasa, a pata de trás mancando e um rastro de sangue com pegadas a 50%, segunda flecha, garra quebrada, serpente desmaiada, olhos pesados, orelha caída e parada onde estava a 25%, e na derrota deita de lado com as patas esticadas, levantando poeira, com as nove estocadas de Ii no Hayata, a serpente estirada no chão com um último espasmo, a poça de sangue, a nuvem desfeita em fumaça, uma pena caindo e um hototogisu cruzando a lua; as listras dos membros saem de `stripes`/`bands`, os dedos de `toeOf` e o contorno da coxa e da espádua segue trechos exatos da silhueta do corpo, cortados pelo `slice` de `art.ts`, e os segmentos das pernas afinam pelo `taper`), a criatura de cada modalidade (vocabulário e leitura de kanjis) escolhida pelo administrador na tela Criaturas e lida de `/api/battles` (tabela `BATTLES`; sem escolha, o dragão)), `WordDrill` (furigana do prompt só depois da correção; recomeça só ao trocar o assunto, o modo ou a revisão em kanji; no vocabulário, sugere a revisão em kanji quando há palavras acertadas em kana e não em kanji; direção, kanji e múltipla escolha travam com a página em andamento), `ContentReader` (gramática e texto: lista por nível com marca e legenda de `StudyStatus`, timer de 20 s; conteúdo aberto em `?id=`, e link do corpo para outro conteúdo, `<a href="/gramatica?id=105">`, entra no histórico do navegador, então voltar reabre o anterior), `ContentForm` (cadastros de gramática e texto), `lore` (lenda, cenário, batalha e fontes de cada criatura, a fonte única da história, aberta pelo "?" da página de criaturas; os componentes só descrevem o desenho), `Dialogs` (`Modal` + alert/error/info/success/confirm/prompt/imagem), `Help` (notificações), `UserFields` (dados pessoais do cadastro e do perfil), `common` | ~6.700 |
| Editor | `RichEditor.tsx`, `extensions.ts` (nós `Furigana` e `VocabularyWord`), `fidelity.ts`, `VocabularyPicker.tsx` | ~5.600 |
| Páginas | 12 em `pages/` (About, Dictionary, Exercises, Grammar, Home, Kanji, Login, Medals, Profile, Text, Transcription, Vocabulary) + 6 de cadastro em `pages/register/` (Exercise, Grammar, Kanji, Subject, Text, Vocabulary) + 3 em `pages/admin/` (Users; Creatures: só a selecionada anima no palco, as miniaturas são imagens do primeiro quadro em `assets/creatures/`, sempre na versão censurada (vão para o repositório), geradas por `npm run thumbnails` (`scripts/thumbnails.mjs` + bancada `thumbnail.html`/`thumbnail.tsx`, fora do build), e cada uma mostra as linhas de código da criatura e do cenário, contadas no build pelo plugin `scripts/code-lines.mjs`; Places: igual, só o lugar escolhido é montado e as miniaturas, de dia e na primavera, ficam em `assets/places/`, geradas pelo mesmo script com a bancada `place.html`, e cada uma mostra as linhas de código da pasta do lugar, contadas pelo mesmo plugin; Usage: barras de telas e funções, gráfico por dia em Recharts e tabelas do uso do sistema; carregada sob demanda com `lazy`) | ~16.000 |
| Estilo | `index.css`: só a interface (variáveis CSS, tema escuro automático, `.status-mark`/`.status-legend`, `.battle`, galeria de criaturas, `.battle-settings`, uso do sistema). Cada criatura, cenário e lugar tem a própria folha ao lado do componente (`Kitsune.css`, `InariRoad.css`, `kiyomizu/Kiyomizu.css`), pedida no registro (`creatures.ts`, `places.ts`); `monsters/Dragon.css` é a base de todas, `monsters/shared.css` guarda os movimentos que mais de uma peça usa, `monsters/parts/Face.css` o rosto das mulheres e `places/places.css` o que os lugares dividem. Animações desligadas com `prefers-reduced-motion` | ~8.370 |

**Rotas:** `/`, `/sobre`, `/login` (públicas, mas `/` sem login vai ao `/login`); `/perfil` e `/perfil/medalhas`
(declaradas direto no `App.tsx`), `/transcricao`, `/vocabulario`, `/kanjis`, `/gramatica`, `/textos`, `/exercicios`,
`/dicionario` (autenticadas); `/professor/{gramatica,vocabulario,assuntos,kanjis,textos,exercicios,criaturas}`
(Administrator ou Teacher; sem papel, a página mostra aviso em vez de redirecionar). `/admin/{usuarios,criaturas,uso}` só Administrator.

**Estado persistido no cliente:** só o token (`sessionStorage["shinrikai.token"]`, por aba) e a escolha
"Usar kanji" (`localStorage["shinrikai.vocabulary.useKanji.<userId>"]`, por aluno).

**Dev e build:** Vite na porta 5173 encaminha `/api` para `http://localhost:5080`. O `npm run build`
roda `tsc -b` e grava em `../wwwroot` (o `wwwroot` do `Nienow.Shinrikai.Web`) com `emptyOutDir`.

### tests/

| Arquivo | O que verifica | Tokens |
|---|---|---|
| `Legacy/LegacyOracle.cs` | cópia literal dos algoritmos adaptativos originais (**não refatorar**) | 1820 |
| `Legacy/LegacyOracleModules.cs` | cópia literal da correção de kanji original | 604 |
| `AdaptiveAlgorithmsTests.cs` | equivalência 1:1 das 4 técnicas, enumerando todas as combinações | 2506 |
| `AdaptiveAnnotationTests.cs` | ordem dos status: bloqueado vence, `Review`, `Mastered`, exercícios acima do nível ignorados | — |
| `VocabularyServiceTests.cs` | paginação, correção (`useKanji`, português sem acento/caixa), monitor, acerto em kanji que vale para o kana, revisão em kanji, `ValidateWord` | 2508 |
| `ModulesTests.cs` | Kanji (1029 combinações vs. oráculo), Grammar (mapa e status), Text (lista com status, fluxo de furigana), Exercises, Dictionary, Transcription | 4530 |
| `KanjiReadingLevelsTests.cs` | `ReadingRequirements`: alinhamento (sonorização, っ), nível exigido, campos 1–3, relatório, escrita no nível | — |
| `PasswordHasherTests.cs` | formato e tamanho do hash, sal, texto puro e iterações antigas pedem rehash | — |
| `SubjectServiceTests.cs` | validação e unicidade de assunto, exclusão recusada quando em uso | — |
| `UserProfileTests.cs` | validação, perfil (e-mail único, troca de senha), conversão de senhas em texto puro | — |
| `MasteryTests.cs` | a regra do domínio: lista vazia, item sem registro, erro pendente, dominado; por modalidade e nível, em `VocabularyServiceTests` e `KanjiServiceTests` | — |
| `BattleServiceTests.cs` | criatura por modalidade, liberação e ordem, vitórias (só com o conteúdo dominado, contador, primeira data, só as do usuário); o SQL e a criação das tabelas em `[DatabaseFact]` | — |
| `FakeMonitors.cs` | `IMonitorStore` em memória compartilhado pelos testes | — |
| `MonitoringStoresTests.cs` | `MonitorStore` e `MonitoringRepository` num Firebird de verdade: modalidades, migração delas, regra aplicada, interação, renomeação do "Proxima anterior" e resumo de uso; `[DatabaseFact]` só roda com `SHINRIKAI_TEST_DB` | — |

Os testes usam fakes escritos à mão (sem biblioteca de mock) e `Random` com seed. Só os `[DatabaseFact]` de `MonitoringStoresTests` e `BattleServiceTests` precisam
de banco (um descartável, criado por `database/create-database.ps1 -SkipUserSecrets`; sem `SHINRIKAI_TEST_DB` são ignorados), e nenhum referencia Api ou Web (Monitoring chega pelos módulos, por causa do `IMonitorStore`). Rodar: `dotnet test Nienow.Shinrikai.sln`; são 2875 testes.

### database/

| Arquivo | Propósito |
|---|---|
| `schema.sql` | 15 generators e 16 tabelas, reconstruídos a partir do SQL legado (Firebird 3/4/5, dialeto 3, UTF8); `USR_PASS` VARCHAR(100), índice único em `UPPER(USR_LOGIN)` |
| `seed.sql` | notificações de ajuda 1, 3, 4, 5, 6, 7, 11 assuntos de vocabulário e uma amostra mínima de conteúdo (3 kanjis, 5 palavras, 2 conteúdos de gramática com exercícios, 1 texto) para rodar e testar; não cria usuários |
| `create-database.ps1` | cria `database/data/SHINRIKAI.FDB` via `isql -i`, roda schema e seed, chama `configure-connection.ps1` |
| `configure-connection.ps1` | grava `ConnectionStrings__ShinrikaiDB` no perfil `Shinrikai` do `launchSettings.json` e em user-secrets |
| `promote-user.ps1` | define `USERS.USR_TYPE` (A, T ou nulo) de um login |
| `docker/init-shinrikai.sh` | schema + seed via isql no primeiro start do volume do container |
| `import/` | conteúdo didático exportado do banco (um arquivo de `INSERT`s por tabela e `load.sql`), num repositório privado próprio. Ignorado pelo Git: o conteúdo não acompanha o código aberto (fluxo em "Guia de navegação") |

## Fluxos de dados

### Login e JWT

```mermaid
sequenceDiagram
    participant W as ClientApp (AuthContext)
    participant A as AuthController
    participant U as UserService
    participant DB as Firebird
    W->>A: POST /api/auth/login {username, password}
    A->>U: LoginAsync
    U->>DB: SELECT USR_PASS (parametrizado)
    U-->>A: TUser (PBKDF2; texto puro legado vira hash)
    A->>A: JwtTokenService.Issue (role, jlpt, shinrikai_session)
    A->>DB: INSERT INTERACTIONS
    A-->>W: {token, expiresAt, user}
    W->>W: sessionStorage["shinrikai.token"]
    Note over W: Próximas chamadas levam Authorization: Bearer.<br/>Ao recarregar, GET /auth/me reidrata o usuário.<br/>401 com token → limpa token; RequireAuth leva ao /login com state.from
```

O perfil usa `GET /api/profile` e `PUT /api/profile`; o `ProfilePage` chama `updateUser` para o
cabeçalho mostrar o nome e o nível novos.

### Sessão de estudo (vocabulário; kanji e transcrição têm a mesma forma)

```mermaid
sequenceDiagram
    participant W as WordDrill
    participant C as VocabularyController
    participant S as VocabularyService
    participant M as MonitorStore (VOC_MONITOR da modalidade)
    W->>C: POST /sessions {subjectId, toJapanese, useKanji, mistakes, multipleChoice}
    C->>S: GenerateAsync (embaralha, páginas de 10)
    C->>S: ApplyVariationAsync (variante sobre a sessão gerada)
    S->>M: GetManyAsync (aptidão no assunto; sem escolha, não apto → múltipla escolha)
    S-->>W: sessão completa (sem estado no servidor)
    W->>C: POST /interactions (navegação, só log)
    W->>C: POST /check {subject, toJapanese, useKanji, answers[wordId, answer]}
    loop cada resposta
        S->>S: Check (kana/kanji exato; português sem acento e caixa)
        S->>M: GetAsync → FragmentVariation.ApplyVocabulary → SaveAsync
        opt acerto com useKanji
            S->>M: o mesmo acerto na linha de kana da direção
        end
    end
    C->>S: ExplainMistakesAsync (meaning da resposta errada que é de outra palavra)
    S-->>W: resultados (expected só quando errado)
```

Com "Usar kanji" (lembrado por aluno no `localStorage`), o prompt vem na forma em kanji e o `reading`
só aparece como furigana depois da correção. Quando o aluno já acerta em kana palavras do assunto que
ainda não acertou em kanji, a tela sugere "Revisar em kanji": uma lista só com elas, sempre em kanji.


### Mapa adaptativo de gramática

```mermaid
sequenceDiagram
    participant R as ContentReader (GrammarPage)
    participant C as GrammarController
    participant S as GrammarService
    participant K as KnowledgeStore (GRA_MONITOR)
    R->>C: GET /api/grammar
    C->>S: GetMapAsync(userId, nível lido do banco)
    S->>K: GetDeclaredAsync
    S->>S: exercícios por gramática + EXE_MONITOR (GetManyAsync)
    S-->>R: grupos por nível (IsUnlocked e status por item)
    R->>C: GET /{id}/requisites (item bloqueado)
    R->>C: GET /{id} (item liberado)
    Note over R: timer de 20 s (READING_TIME_MS)
    R->>C: POST /{id}/knowledge
    C->>K: DeclareAsync → libera os dependentes
    R->>R: New → Studied só no estado local
```

A lista não é recarregada depois da declaração: dependentes liberados e status vindos de exercícios só
aparecem ao recarregar a página. A leitura de textos usa o mesmo `ContentReader` e o mesmo status.

### Leitura de texto com stretchtext

```mermaid
sequenceDiagram
    participant T as TextPage
    participant C as TextController
    participant S as TextService
    participant M as MonitorStore (TRL_MONITOR)
    T->>C: GET /api/texts/{id}
    C->>S: GetForReadingAsync
    S->>S: ConvertFuriganaNotation + ReferencedWordIds
    S->>M: GetCountersAsync(ids)
    S-->>T: HTML com <rt style="display: none;"> nas palavras conhecidas
    T->>T: clique no .stretchText com <rt> oculto
    T->>C: POST /texts/words/{data-id}/lack-of-knowledge
    C->>M: RegisterLackOfKnowledge (Counter = 10)
    T->>T: mostra a furigana
```

### Exercícios

`GET /api/exercises?grammarId|textId` devolve ids filtrados por nível e embaralhados (`AdaptiveOrdering`).
Depois, `GET /{id}` devolve a pergunta sem a resposta, e o front embaralha as opções.
`POST /{id}/check {answer}` compara com `EXR_RIGHT`, aplica `ApplyExercise` em `EXE_MONITOR` e devolve
`Response`; no erro, a mensagem cita o texto da opção correta.

## Convenções

- **C#:**
  - `ImplicitUsings` desligado: todo arquivo declara seus `using`, com `System.*` primeiro e fora do namespace.
  - Namespaces sempre em bloco (`namespace X { }`).
  - Primary constructors, classes `sealed`; DTOs também são classes (sem records).
  - Alias `using Monitor = Nienow.Helper.Monitor;`.
  - Nos controllers, `Core.Response` é qualificado, para não colidir com `ControllerBase.Response`.
- **Camadas:** controller fino → serviço (regras, `Response` para validação) → repositório (SQL). Erros de
  validação viram 400; exceções viram ProblemDetails no `ApiExceptionHandler`.
- **SQL:** sempre parametrizado com `@NOME`. As colunas têm prefixo de 3 letras por tabela (`USR_`, `VCB_`,
  `KNJ_`, `GRM_`, `TXT_`, `EXR_`…). IDs vêm de `GEN_ID(<generator>, 1)` dentro do INSERT, sem triggers.
- **Níveis JLPT:** gravados como string (`"N5"`) e lidos com `Enum.TryParse` ignorando caixa. Nulo é `None`,
  exceto em gramática e na listagem de textos, onde nulo vale N5.
- **Idioma:** comentários, mensagens e UI em português; ações de interação sem acento ("Pagina inicial").
- **Testes:** nomes em snake_case descritivo; theories com `MemberData` enumerando o espaço de entrada e
  comparando com o oráculo legado; fakes `private sealed class` dentro dos testes.
- **Front:**
  - Toda chamada passa por `api<T>()`.
  - Estado só local (`useState`); os únicos contextos são Auth e Dialogs.
  - Edição guiada por query string (`?id=`, `?grammarId=`, `?textId=`).
  - Todos os pacotes `@tiptap/*` fixados em 2.27.3, sem `^`.

## Pegadinhas

1. **Limiares diferentes por módulo** são intencionais (cópia do original). Na transcrição, acertar com
   `Counter == 1` só decrementa e não conta sucesso. Não "corrija" sem atualizar o oráculo e a monografia.
2. **`TMN_` é prefixo de duas tabelas** (`TRL_MONITOR` e `TEX_MONITOR`). Generators com nomes quase iguais:
   `GRAMMAR_ID_GEN`/`GRAMONITOR_ID_GEN`, `TEXTS_ID_GEN`/`TEXMONITOR_ID_GEN`, e `TRLCMONITOR_ID_GEN` (com C).
3. **Stretchtext compartilha `TRL_MONITOR` com a transcrição.** Clicar numa palavra num texto põe
   `Counter = 10` e ela entra na lista de erros da transcrição. Palavra sem linha no monitor tem a furigana
   **escondida** até o primeiro clique.
4. **Contrato do HTML de texto:** `<span class="stretchText" data-id="VCB_ID"><ruby><rb>…</rb><rt>…</rt></ruby></span>`.
   O editor (`extensions.ts`), o backend (`Stretchtext`) e o clique na `TextPage` dependem desse formato
   exato. Atributos extras no span se perdem no modo visual; o `fidelity.ts` detecta e abre em modo HTML.
5. **`HasKnowledge` usa `Split(';').Length` bruto:** um pré-requisito malformado (espaço, `;` no fim)
   bloqueia o tópico para sempre.
6. **`GET /api/grammar/{id}` e `GET /api/texts/{id}` não checam bloqueio no servidor.** O bloqueio é feito
   só pelo mapa e pela UI; um aluno que chame o endpoint direto recebe o conteúdo.
7. **Kanji por nível exato**: cada nível traz só os seus kanjis; o N1 traz também os sem nível.
8. **Senhas com hash PBKDF2** (`PasswordHasher`, formato `PBKDF2$SHA256$<iterações>$<sal>$<hash>`).
   `DatabaseMigration.cs` roda ao iniciar a API: aumenta `USR_PASS` para 100 e converte o texto puro
   da base antiga (não tem volta). Script que gravar senha direto no banco deve gravar o hash, ou a
   próxima subida da API converte.
9. **Segredos de desenvolvimento versionados:**
   - `appsettings*.json` tem uma chave JWT de desenvolvimento.
   - O `launchSettings.json` tem a connection string do banco local com a senha padrão do Firebird.
   - Em produção, use `Jwt__Key` e `ConnectionStrings__ShinrikaiDB` por variável de ambiente.
10. **Connection string:** o perfil `Shinrikai` do `launchSettings.json` tem prioridade sobre user-secrets.
    Rode a API com esse perfil (`--launch-profile Shinrikai`) ou configure por user-secrets/variável.
11. **Banco antigo é ODS 11.2 (Firebird 2.5)**: os Firebird 4 e 5 não abrem. Converta com `gbak` (backup no 2.5,
    restore no 5). `ShinrikaiDB.Explain` reconhece esse erro, Legacy_Auth, senha errada, arquivo e rede.
12. **`MonitorStore.SaveAsync` lê e depois insere sem lock.** Dois primeiros acertos simultâneos do mesmo
    usuário e item batem na constraint `UNIQUE(usuário, item)` e um deles falha com 500. Os monitores são por aluno e
    o "Corrigir" fica desabilitado durante a correção, então só duas abas do mesmo aluno chegam a isso.
13. **Dicionário carrega a tabela VOCABULARY inteira** a cada busca.
14. **`ReverseProxy:Enabled=true` confia em qualquer proxy** (listas de redes e proxies conhecidos limpas).
    Só use com a API isolada atrás do proxy.
15. **Mídia** é servida sempre como `image/jpeg` ou `audio/mpeg`. O front busca como blob autenticado,
    porque `<img src>` não manda o JWT.
16. **`npm run build` apaga `Nienow.Shinrikai.Web/wwwroot`** (`emptyOutDir`). A pasta é ignorada pelo git.
17. **`StrictMode` no dev** executa os efeitos duas vezes: logs de interação e a janela de ajuda disparam
    em dobro só em desenvolvimento.
18. **Anotação adaptativa:** `Review` pode aparecer num item não lido, e só sai quando os acertos alcançam
    os erros (o `EXE_MONITOR` nunca zera). `Mastered` exige cada exercício acertado ao menos uma vez.
    `GET /api/grammar` e `/api/texts` agora fazem 4–5 consultas, e o `GetManyAsync` monta um `IN` sem
    limite com todos os exercícios ligados a gramática ou texto.
19. **Editor reescreve o HTML ao abrir:** no modo visual sem perdas, o conteúdo carregado já vira o HTML
    normalizado do TipTap (`<b>` → `<strong>`), e salvar grava essa forma.
20. **`Dialogs` tem um só slot:** um segundo diálogo simultâneo substitui o primeiro, cuja promise nunca
    resolve. O `RichEditor` ainda usa `window.confirm` ao voltar para o modo visual.
21. **Pasta `Nienow.Shinrikai/` vazia** na raiz é sobra do projeto legado removido; não está na `.sln`
    nem no git.
22. **Visual Studio e troca de branch:** trocar para um branch com o projeto legado (MVC 5) com a solução
    aberta faz o VS tentar migrar os `.csproj` antigos e travar. Feche a solução antes.
23. **CSS de uma peça não chega às outras:** cada criatura só carrega as folhas listadas em `creatures.ts`. Classe ou
    `@keyframes` usado por outra peça vai para `monsters/shared.css` (ou a folha entra na lista dela); fora disso a
    animação some sem erro. As folhas chegam em qualquer ordem, então uma não pode vencer a outra só por vir depois.
24. **`@property` vale para a página inteira**, inclusive depois de trocar de criatura: o nome precisa ser só da peça
    (`--nigo-shut`, `--cyber-rest-r`). O `--amp`, número sem unidade nas criaturas, zerava o `--amp` em graus dos lugares.

## Guia de navegação

- **Novo endpoint num módulo existente:**
  1. Método no `XRepository.cs` e no `XService.cs` do módulo.
  2. Ação no controller em `Nienow.Shinrikai.Api/Controllers/`, com `[Authorize(Roles = Roles.ContentEditors)]`
     se for de cadastro.
  3. Tipo em `Nienow.Shinrikai.Web/ClientApp/src/api/types.ts` e chamada na página.
- **Novo módulo de domínio:**
  1. Projeto `Nienow.Shinrikai.X` → `DataBaseConn` + `Core` (+ `Monitoring` se usar `IMonitorStore`/`IKnowledgeStore`).
  2. Referência no `Nienow.Shinrikai.Api.csproj`, registro scoped em `Program.ConfigureServices`.
  3. Controller.
  4. Referência no projeto de testes e entrada na `.sln`.
- **Mudar uma regra adaptativa:**
  1. `Nienow.Shinrikai.Core/Adaptive/*`.
  2. Os testes em `AdaptiveAlgorithmsTests.cs` comparam com `tests/.../Legacy/LegacyOracle.cs`; ajuste o
     teste conscientemente e mantenha o oráculo intacto.
  3. A anotação (`AdaptiveAnnotation`) não tem oráculo: `AdaptiveAnnotationTests.cs`; marcas e legenda em
     `ContentReader.tsx` (`STATUS`) e `index.css` (`.status-mark`).
- **Novo contador por usuário:** nova instância de `MonitorTable` em `MonitorStore.cs`, tabela e generator
  em `database/schema.sql`.
- **Nova tela no front:**
  1. Página em `Nienow.Shinrikai.Web/ClientApp/src/pages/` (ou `pages/register/`).
  2. Item (com `page`) em `menu.tsx`; a rota sai dele, com `RequireAuth` (e `editors` no menu do
     professor). Página fora do menu, como `/perfil` e `/perfil/medalhas`, ganha `<Route>` direto no `App.tsx`.
  3. Formulário com dados pessoais reaproveita `components/UserFields.tsx`; mensagens usam `useDialogs()`.
  4. Ajuda: id em `components/Help.tsx` e linha em `NOTIFICATIONS` (`seed.sql`).
- **Nova criatura, cenário ou lugar:**
  1. Desenho em `components/monsters/`, `scenes/` ou `places/<lugar>/`, com o CSS num arquivo de mesmo nome ao lado.
  2. Entrada em `battle/creatures.ts` (ou `places/places.ts`) com `lazyArt`, listando o componente e as folhas dele, do
     cenário e das peças emprestadas; história em `battle/lore.ts`.
  3. Miniatura: `npm run thumbnails -- <criatura ou lugar>` (o cenário aparece na miniatura da criatura).
  4. Criatura ganha medalha: relevo em `medals/emblems/` e entrada em `medals/medals.ts` (sem ela não compila). A medalha aparece
     igual para todos, inclusive menores: nada de nudez, sangue ou cadáver.
  5. Som: partitura em `battle/scores/<chave>.ts` (modelo: `kasha.ts`). Cada som se prende ao nome de um `@keyframes`, a um
     `<animate>` ou marca `data-sound`, ou ao relógio do svg: quem renomeia um keyframe ou muda o tempo de um gesto confere a
     partitura, porque o som some sem erro. Gravação nova é CC0 e entra em `recordings.ts`.
- **Criaturas dos professores:** o administrador marca e ordena (arrastando) em `/admin/criaturas` (`pages/admin/CreaturesPage.tsx`) e o
  professor vê em `/professor/criaturas` (`pages/TeacherCreaturesPage.tsx`); criatura nova começa não liberada e no fim.
  É na tela do professor que se escolhe, entre as liberadas, a criatura da batalha de cada modalidade (vale para todos os alunos).
- **Editor de texto:** `Nienow.Shinrikai.Web/ClientApp/src/editor/RichEditor.tsx` (barra e modos), `extensions.ts` (nós),
  `fidelity.ts` (checagem), `VocabularyPicker.tsx` (escolher a palavra).
- **Autenticação/papéis:**
  - `Auth/JwtTokenService.cs`, `Program.ConfigureAuthentication`, `Roles` em `UserModel.cs`.
  - No front: `auth/AuthContext.tsx`, `api/client.ts`, `RequireAuth` em `App.tsx`.
- **Banco:**
  - Schema: `database/schema.sql`.
  - Criar o banco local: `database/create-database.ps1`.
  - Apontar a API: `database/configure-connection.ps1`.
  - Dar papel de professor/admin: tela Administrador → Manutenção de usuários (`/admin/usuarios`, API `/api/users`);
    o primeiro administrador sai de `database/promote-user.ps1 -Login x`.
- **Conteúdo didático novo (gramática, exercícios, kanji, vocabulário, textos):**
  - O conteúdo nunca entra neste repositório, que é público. Fica num repositório privado de conteúdo,
    clonado em `database/import/` (pasta ignorada pelo `.gitignore`). O `seed.sql` guarda só a amostra
    mínima para rodar e testar e não cresce com conteúdo real.
  - Para cadastrar:
    1. Backup (gbak) dos bancos.
    2. Gravar o conteúdo pelas telas do professor, ou por um script avulso que não é commitado.
    3. Aplicar no local, no Docker e no Azure.
  - Depois de gravar, exportar do banco que tem tudo e versionar no repositório de conteúdo:
    `ISC_USER=SYSDBA ISC_PASSWORD=... node database/import/export.mjs localhost/3050:<banco>`, depois
    `git -C database/import add -A`, commit e push.
  - O exportador grava um arquivo de `INSERT`s por tabela de conteúdo, com o ID original e as colunas do
    `schema.sql`.
  - Mudou o `schema.sql` numa tabela de conteúdo, então exportar de novo.
  - Banco novo com o conteúdo: `schema.sql` e depois `isql -b -q -ch UTF8 -i load.sql <banco>`, rodado de dentro de
    `database/import/`, sem o `seed.sql`, que usa os mesmos IDs.
- **Hospedagem:**
  - Seção `Kestrel` e `ReverseProxy` do `appsettings.json`.
  - Endereço da API usado pela interface: `ReverseProxy:Clusters:api` no `appsettings.json` do Web.
  - Publicar: `dotnet publish Nienow.Shinrikai.Api -c Release` e `dotnet publish Nienow.Shinrikai.Web -c Release`
    (este já roda o build do React).
- **Containers:**
  - `compose.yaml` na raiz, segredos no `.env` (modelo em `.env.example`). Só a interface é publicada
    (porta 8090 no host, `WEB_PORT` no `.env`); o Firebird aparece em `localhost:3055`.
  - As imagens escutam na 8080 via `Kestrel__Endpoints__Http__Url`, porque o `appsettings.json` usa `localhost`.
  - O `init-shinrikai.sh` só roda com o volume vazio. Mudou o schema, então `docker compose down -v`.
- **Azure** (detalhes em `infra/README.md`; `azure-publish.bat` é o atalho de um comando):
  - Infra em `infra/*.bicep`, implantada pelo `infra/deploy.ps1`. Os segredos ficam em `infra/.azure.env`
    (ignorado pelo git) e viram segredos dos Container Apps e o `firebird.env` da VM.
  - A interface chama a API em `http://shinrikai-api` (ingress interno). A API chama o Firebird em
    `10.10.2.4:3050` (IP fixo da VM).
  - O cloud-init da VM roda uma vez só: mudar `schema.sql` ou as senhas não alcança uma VM já criada.
  - O `deploy.yml` só troca as imagens. Para mudar ambiente, segredos ou escala, use o `deploy.ps1`.
- **CI:** `.github/workflows/build.yml`. O Sonar é não bloqueante e cada comando fica no seu step.
