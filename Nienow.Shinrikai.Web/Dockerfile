# syntax=docker/dockerfile:1
# Imagem da interface: build do React + host Kestrel que serve o SPA e encaminha /api (YARP).
# Contexto de build: a raiz do repositório.
#   docker build -f Nienow.Shinrikai.Web/Dockerfile -t shinrikai-web .
# Endereço da API no ambiente: ReverseProxy__Clusters__api__Destinations__shinrikai-api__Address.

# 1. Build do React (o vite.config.ts grava em ../wwwroot).
FROM node:22-bookworm-slim AS client
WORKDIR /src/Nienow.Shinrikai.Web/ClientApp
COPY Nienow.Shinrikai.Web/ClientApp/package.json Nienow.Shinrikai.Web/ClientApp/package-lock.json ./
# Cache do npm fora da imagem: quando o package-lock muda, só baixa os pacotes novos.
RUN --mount=type=cache,target=/root/.npm npm ci
COPY Nienow.Shinrikai.Web/ClientApp/ ./
# O Node limita o heap a uma fração da memória da VM, e o build das criaturas e lugares em SVG usa ~2 GB:
# o WSL precisa de uns 5 GB (memory no .wslconfig), senão o build roda em swap e leva meia hora.
ENV NODE_OPTIONS=--max-old-space-size=3072
RUN npm run build

# Com `--build-context wwwroot=Nienow.Shinrikai.Web/wwwroot`, o build já feito fora do Docker entra no lugar
# deste estágio e o de cima nem roda (docker-publish.bat e infra/deploy.ps1).
FROM scratch AS wwwroot
COPY --from=client /src/Nienow.Shinrikai.Web/wwwroot /

# 2. Publicação do host .NET, reaproveitando o wwwroot do estágio anterior (sem rodar o npm de novo).
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY global.json Directory.Build.props ./
COPY Nienow.Shinrikai.Web/Nienow.Shinrikai.Web.csproj Nienow.Shinrikai.Web/
RUN dotnet restore Nienow.Shinrikai.Web/Nienow.Shinrikai.Web.csproj
COPY --exclude=ClientApp Nienow.Shinrikai.Web/ Nienow.Shinrikai.Web/
COPY --from=wwwroot / Nienow.Shinrikai.Web/wwwroot
RUN dotnet publish Nienow.Shinrikai.Web/Nienow.Shinrikai.Web.csproj -c Release -o /app --no-restore -p:SkipClientApp=true

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app .

ENV Kestrel__Endpoints__Http__Url=http://*:8080 \
    ASPNETCORE_HTTP_PORTS=
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "Nienow.Shinrikai.Web.dll"]
