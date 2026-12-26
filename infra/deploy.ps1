<#
.SYNOPSIS
  Implanta (ou atualiza) o Shinrikai no Azure: infra/main.bicep + imagens no Azure Container Registry.

.DESCRIPTION
  1. Gera, na primeira vez, os segredos em infra/.azure.env (ignorado pelo git) e a chave SSH da VM
     em ~/.ssh/shinrikai-azure.
  2. Implanta a infraestrutura mantendo as imagens que os Container Apps já usam. Só quando o Bicep, o
     cloud-init, os segredos ou os parâmetros mudaram desde a última vez (infra/.azure.deployed), ou com -Infra.
  3. Monta as imagens com o Docker local e envia ao registry só as que mudaram, atualizando o Container App
     de cada uma (pule com -SkipImages).
  4. Grava no GitHub as variáveis AZURE_* do login OIDC do workflow (junto com a infraestrutura).

  Requer: az login, gh auth login, Docker em execução e o repositório como pasta atual ou pai.

.EXAMPLE
  .\infra\deploy.ps1 -Preview        # só mostra o que seria criado ou alterado (what-if)
  .\infra\deploy.ps1
  .\infra\deploy.ps1 -SkipImages
  .\infra\deploy.ps1 -Infra          # reimplanta a infraestrutura mesmo sem mudanças
  .\infra\deploy.ps1 -Location chilecentral
#>
param(
    [string]$Location = 'northcentralus',
    [string]$ResourceGroup = 'rg-shinrikai',
    [string]$Repository = 'ecmnienow/Shinrikai',
    [switch]$SkipImages,
    [switch]$Infra,
    [switch]$Preview
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

function Invoke-Az {
    $output = & az @args
    if ($LASTEXITCODE -ne 0) { throw "Falhou: az $($args -join ' ')" }
    return $output
}

function New-RandomBytes([int]$Count) {
    $bytes = New-Object byte[] $Count
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    return $bytes
}

# ------------------------------------------------------------ Segredos e chave SSH

$secretsFile = Join-Path $PSScriptRoot '.azure.env'
if (-not (Test-Path $secretsFile)) {
    # Hexadecimal: seguro dentro do YAML do cloud-init, do .env do container e da connection string.
    $hex = { param($n) -join ((New-RandomBytes $n) | ForEach-Object { $_.ToString('x2') }) }
    $content = "# Segredos do Shinrikai no Azure (gerados pelo deploy.ps1). Não versionar.`n" +
        "FIREBIRD_ROOT_PASSWORD=$(& $hex 16)`nFIREBIRD_PASSWORD=$(& $hex 16)`n" +
        "JWT_KEY=$([Convert]::ToBase64String((New-RandomBytes 48)))`n"
    [IO.File]::WriteAllText($secretsFile, $content, (New-Object Text.UTF8Encoding($false)))
    Write-Host "Segredos gerados em $secretsFile"
}
$secrets = @{}
foreach ($line in Get-Content $secretsFile) {
    if ($line -match '^\s*([A-Z_]+)=(.+)$') { $secrets[$matches[1]] = $matches[2].Trim() }
}

$sshKey = Join-Path $HOME '.ssh\shinrikai-azure'
if (-not (Test-Path "$sshKey.pub")) {
    New-Item -ItemType Directory -Force (Split-Path $sshKey) | Out-Null
    # Via cmd: o PowerShell 5.1 descarta argumentos vazios, e o ssh-keygen precisa de -N "" (sem senha).
    cmd /c "ssh-keygen -q -t rsa -b 4096 -N `"`" -C shinrikai-azure -f `"$sshKey`""
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao gerar a chave SSH.' }
}
$sshPublicKey = (Get-Content "$sshKey.pub" -Raw).Trim()

# ------------------------------------------------------------ Estado atual

$rgExists = (Invoke-Az group exists --name $ResourceGroup) -eq 'true'
$vmExists = $false
$images = @{ api = ''; web = '' }
if ($rgExists) {
    $vmExists = [bool](az vm list -g $ResourceGroup --query "[?name=='vm-shinrikai-db'].name" -o tsv)
    $apps = Invoke-Az resource list -g $ResourceGroup --resource-type Microsoft.App/containerApps --query '[].name' -o tsv
    foreach ($app in 'api', 'web') {
        if ($apps -contains "shinrikai-$app") {
            $images[$app] = Invoke-Az resource show -g $ResourceGroup -n "shinrikai-$app" --resource-type Microsoft.App/containerApps `
                --query 'properties.template.containers[0].image' -o tsv
        }
    }
}

function Deploy-Infra([string]$ApiImage, [string]$WebImage) {
    # Parâmetros num arquivo temporário, para as senhas não aparecerem na linha de comando.
    $parameters = @{
        '$schema'      = 'https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#'
        contentVersion = '1.0.0.0'
        parameters     = @{
            location             = @{ value = $Location }
            resourceGroupName    = @{ value = $ResourceGroup }
            sshPublicKey         = @{ value = $sshPublicKey }
            vmExists             = @{ value = $script:vmExists }
            firebirdRootPassword = @{ value = $secrets['FIREBIRD_ROOT_PASSWORD'] }
            firebirdPassword     = @{ value = $secrets['FIREBIRD_PASSWORD'] }
            jwtKey               = @{ value = $secrets['JWT_KEY'] }
            apiImage             = @{ value = $ApiImage }
            webImage             = @{ value = $WebImage }
            githubRepository     = @{ value = $Repository }
        }
    }
    $file = Join-Path ([IO.Path]::GetTempPath()) "shinrikai-params-$PID.json"
    [IO.File]::WriteAllText($file, ($parameters | ConvertTo-Json -Depth 5), (New-Object Text.UTF8Encoding($false)))
    try {
        if ($Preview) {
            Invoke-Az deployment sub what-if --name shinrikai --location $Location `
                --template-file (Join-Path $PSScriptRoot 'main.bicep') --parameters "@$file" | Out-Host
            return $null
        }
        Write-Host "Implantando infra/main.bicep em $Location ($ResourceGroup)..."
        $json = Invoke-Az deployment sub create --name shinrikai --location $Location `
            --template-file (Join-Path $PSScriptRoot 'main.bicep') --parameters "@$file" --query properties.outputs -o json
        $script:vmExists = $true
        [IO.File]::WriteAllText($stateFile, $infraHash)
        return ($json | Out-String | ConvertFrom-Json)
    }
    finally {
        Remove-Item $file -ErrorAction SilentlyContinue
    }
}

# ------------------------------------------------------------ Implantação

# Cada implantação do Bicep leva cerca de um minuto: sem mudança no que ela recebe, só as imagens são trocadas.
$stateFile = Join-Path $PSScriptRoot '.azure.deployed'
$infraInput = (Get-Content (Join-Path $PSScriptRoot '*.bicep'), (Join-Path $PSScriptRoot 'cloud-init.yaml'), $secretsFile -Raw) -join "`n"
$sha = [Security.Cryptography.SHA256]::Create()
$infraHash = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes("$infraInput`n$Location`n$ResourceGroup`n$Repository`n$sshPublicKey")))
$appsExist = $images.api -and $images.web
$deployInfra = $Infra -or $Preview -or -not $appsExist -or -not (Test-Path $stateFile) -or (Get-Content $stateFile -Raw) -ne $infraHash

if ($deployInfra) {
    $outputs = Deploy-Infra $images.api $images.web
    if ($Preview) { return }
}
else {
    Write-Host 'Infraestrutura sem mudanças desde a última implantação (use -Infra para forçar).'
    $outputs = Invoke-Az deployment sub show --name shinrikai --query properties.outputs -o json | Out-String | ConvertFrom-Json
}

if (-not $SkipImages) {
    $registry = $outputs.registryName.value
    $server = $outputs.registryServer.value
    $tag = (git rev-parse --short HEAD).Trim()
    # Com mudanças não commitadas o commit não identifica a imagem; repetir a tag não criaria revisão nova no app.
    if (git status --porcelain) { $tag += "-local$(Get-Date -Format yyyyMMddHHmm)" }

    # Fora do Docker, onde o build do React pediria uns 5 GB para o WSL.
    npm --prefix Nienow.Shinrikai.Web/ClientApp run build
    if ($LASTEXITCODE -ne 0) { throw 'Falha no build do React.' }

    Invoke-Az acr login --name $registry | Out-Null
    $changed = @()
    foreach ($app in 'api', 'web') {
        $image = "$server/shinrikai-${app}:$tag"
        $dockerfile = if ($app -eq 'api') { 'Nienow.Shinrikai.Api/Dockerfile' } else { 'Nienow.Shinrikai.Web/Dockerfile' }
        Write-Host "Montando $image..."
        # Sem provenance: o atestado traz a hora do build e mudaria o Id mesmo com tudo em cache.
        docker build --provenance=false --build-context wwwroot=Nienow.Shinrikai.Web/wwwroot -f $dockerfile -t $image .
        if ($LASTEXITCODE -ne 0) { throw "Falha ao montar $image." }
        # Build todo em cache devolve a mesma imagem (mesmo Id) que o app já roda: nada a enviar.
        $running = if ($images[$app]) { docker images -q --no-trunc $images[$app] }
        if ($running -and $running -eq (docker images -q --no-trunc $image)) {
            Write-Host "shinrikai-$app sem mudanças: continua com $($images[$app])."
            continue
        }
        docker push $image
        if ($LASTEXITCODE -ne 0) { throw "Falha ao enviar $image." }
        $images[$app] = $image
        $changed += $app
    }
    if (-not $appsExist) {
        $outputs = Deploy-Infra $images.api $images.web
    }
    else {
        foreach ($app in $changed) {
            Write-Host "Atualizando shinrikai-$app..."
            Invoke-Az containerapp update -g $ResourceGroup -n "shinrikai-$app" --image $images[$app] --query properties.latestRevisionName -o tsv | Out-Null
        }
    }
}

if ($deployInfra) {
    # Ids para o deploy.yml entrar no Azure por OIDC. Não são segredos: vão como variáveis do repositório.
    $account = Invoke-Az account show -o json | Out-String | ConvertFrom-Json
    foreach ($variable in @(@('AZURE_CLIENT_ID', $outputs.githubClientId.value), @('AZURE_TENANT_ID', $account.tenantId), @('AZURE_SUBSCRIPTION_ID', $account.id))) {
        gh variable set $variable[0] --repo $Repository --body $variable[1]
        if ($LASTEXITCODE -ne 0) { throw "Falha ao gravar $($variable[0]) em $Repository (gh auth status)." }
    }
}

if ($outputs.webUrl.value) {
    Write-Host "Shinrikai no ar: $($outputs.webUrl.value)"
}
else {
    Write-Host 'Infraestrutura pronta. Os Container Apps são criados quando houver imagens (rode sem -SkipImages).'
}
