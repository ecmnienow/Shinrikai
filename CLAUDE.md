# Shinrikai

## Visão geral do código

Sistema hipermídia adaptativa para estudo de japonês (TCC de Éverton C. M. Nienow, UCS), portado de
ASP.NET MVC 5 / .NET Framework 4.5 / IIS para .NET 10 + React. O núcleo acadêmico são as 4 técnicas de
adaptatividade em `Nienow.Shinrikai.Core/Adaptive`, testadas 1:1 contra cópias literais do código original
em `tests/Nienow.Shinrikai.Tests/Legacy` (não refatore essas cópias).

**Stack:**
- Backend: ASP.NET Core em Kestrel (API `/api`, JWT, Swagger), ADO.NET parametrizado sobre Firebird 5.0.4,
  xUnit.
- Front: React 18 + Vite + TipTap 2.27.3; Recharts 3 só na tela de uso (carregada sob demanda).

**Estrutura:**
- Bibliotecas base: `Nienow.Helper`, `Nienow.Shinrikai.Core`, `Nienow.DataBaseConn`.
- Um projeto por domínio (`Nienow.Shinrikai.{User,Vocabulary,Kanji,Grammar,Text,Exercises,Dictionary,Monitoring}`),
  cada um com repositório + serviço.
- API em `Nienow.Shinrikai.Api/` (só `/api`); corpos de requisição/resposta em `Models/XModel.cs`, nunca dentro da controller.
- Interface em `Nienow.Shinrikai.Web/`: host Kestrel que serve o build do React e encaminha `/api` para a
  API via YARP; o fonte React fica em `Nienow.Shinrikai.Web/ClientApp/`.
- Scripts do banco em `database/`, testes em `tests/`.
- Conteúdo didático (gramática, exercícios, kanji, vocabulário, textos) nunca é commitado aqui: vive no
  repositório privado clonado em `database/import/` e o `seed.sql` só tem a amostra mínima. Fluxo para
  conteúdo novo em [docs/CODEBASE_MAP.md](docs/CODEBASE_MAP.md), "Guia de navegação".

**Convenções:**
- `ImplicitUsings` desligado: usings explícitos, `System.*` primeiro.
- Namespaces sempre em bloco (`namespace X { }`).
- SQL sempre parametrizado.
- Dependências: construtor primário com cada campo inicializado direto na declaração
  (`class X(IRepo repository) { private readonly IRepo _repository = repository; }`); nada de construtor que
  só repete `_x = x;`. Os métodos usam os campos `_nome`, não os parâmetros do construtor.
- Sintaxe clássica de C#: `new List<T>()` e `new[] { }` (sem `[]`/`..`), `== null` (sem `is null`/
  `is { } x`), `if`/`switch` comum (sem switch expression), `@"..."` para SQL (sem `"""`), sem ranges ou
  funções locais. Sem records: DTO é `sealed class` com construtor primário e propriedades `{ get; } = x;`;
  tuplas só nos parâmetros SQL `("@ID", id)`.
- `out var` em vez de declarar a variável antes: `if (int.TryParse(item.Trim(), out var id))`; `out _` quando o
  valor não é usado.
- Valor que pode ser nulo seguido de membro usa `?.` com `??`: `IsValidPage(request.Answers?.Count ?? 0)`,
  `found?.JLPT ?? EJLPT.None`, em vez de `x == null || x.Count...` ou `x == null ? ... : x.Y`.
- Texto misturado com variável usa interpolação (`$"{id} {request.Name}"`, `$@"..."` no SQL), não `+`.
- Nunca código verboso: métodos de uma linha com `=>`, inicializador de coleção em vez de `.Add` repetido,
  sem temporários, wrappers ou comentários óbvios. Sintaxe clássica não justifica inflar o código.
- Mas nunca espremer um bloco simples numa linha confusa: guardas `if (...) return`, laços curtos e
  condições separadas continuam como bloco. `??`, `?.` e ternário simples são bem-vindos.
- Cada domínio tem `XModel.cs`, `XRepository.cs` e `XService.cs`.
- Comentários e UI em português.

**Comandos:**
- Testes: `dotnet test Nienow.Shinrikai.sln`.
- API: `dotnet run --project Nienow.Shinrikai.Api --launch-profile Shinrikai` (porta 5080).
- Front em dev: `npm --prefix Nienow.Shinrikai.Web/ClientApp run dev` (porta 5173, Vite encaminha `/api`).
- Interface como em produção: `npm --prefix Nienow.Shinrikai.Web/ClientApp run build` e
  `dotnet run --project Nienow.Shinrikai.Web` (porta 5090).
- Banco local: `database/create-database.ps1`.
- Miniaturas das páginas de criaturas e de lugares, depois de criar ou mudar um desenho:
  `npm --prefix Nienow.Shinrikai.Web/ClientApp run thumbnails [-- criatura ou lugar ...]` (precisa de Chrome ou Edge).

Para a arquitetura detalhada, consulte [docs/CODEBASE_MAP.md](docs/CODEBASE_MAP.md).
