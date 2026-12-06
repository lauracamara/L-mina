$ErrorActionPreference = 'Stop'
$project = 'fnoiajqlydqqdxjesnzq'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

function Read-TestPassword([string] $Account) {
    $secure = Read-Host "Senha da conta ficticia $Account" -AsSecureString
    try {
        if ($secure.Length -eq 0) { throw 'Senha vazia. Ensaio cancelado.' }
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
        try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
        finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
    } finally { $secure.Dispose() }
}

try {
    $null = Get-Command node.exe -ErrorAction Stop
    $server = [System.Net.WebRequest]::Create('http://127.0.0.1:4179/app/diagnostico')
    $server.Proxy = $null
    $server.Timeout = 3000
    $response = $server.GetResponse()
    $response.Close()
    Write-Host "Ensaio exclusivo no Lumina Staging ($project)."
    Write-Host 'Serao gravados uma questao reservada ficticia, a atribuicao e a resposta do estudante ficticio.'
    Write-Host 'As senhas sao lidas em campos mascarados. O ensaio nao carrega o catalogo.'
    $expected = "DIAGNOSTICO $project"
    $confirmation = Read-Host "Para autorizar a gravacao, digite $expected"
    if (([string]$confirmation).Trim() -cne $expected) {
        Write-Host 'Confirmacao ausente. Ensaio cancelado sem gravacao.'
        return
    }
    $credentials = @{ confirm = $expected; admin = (Read-TestPassword 'admin'); student = (Read-TestPassword 'estudante') }
    try {
        $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
        $credentials | ConvertTo-Json -Compress | & node.exe tests/staging-visual.mjs
        if ($LASTEXITCODE -ne 0) {
            throw 'Ensaio interrompido. Nao execute novamente antes de conferir a ultima etapa.'
        }
    } finally { $credentials.Clear(); $credentials = $null }
} catch {
    Write-Host $_.Exception.Message
} finally {
    $null = Read-Host 'Pressione Enter para fechar'
}
