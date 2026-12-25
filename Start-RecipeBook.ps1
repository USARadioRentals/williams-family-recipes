param(
    [int]$Port = 8765,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataFile = Join-Path $RootDir "recipes-data.json"
$UploadsDir = Join-Path $RootDir "added-photos"

if (-not (Test-Path $UploadsDir)) {
    New-Item -ItemType Directory -Path $UploadsDir | Out-Null
}

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".png"  = "image/png"
    ".webp" = "image/webp"
    ".gif"  = "image/gif"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".webmanifest" = "application/manifest+json; charset=utf-8"
}

function Send-HttpResponse {
    param(
        [System.IO.Stream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$ContentType,
        [byte[]]$BodyBytes
    )
    $Header = "HTTP/1.1 $StatusCode $StatusText`r`n" +
              "Content-Type: $ContentType`r`n" +
              "Content-Length: $($BodyBytes.Length)`r`n" +
              "Cache-Control: no-cache`r`n" +
              "Connection: close`r`n`r`n"
    $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($Header)
    $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
    if ($BodyBytes.Length -gt 0) {
        $Stream.Write($BodyBytes, 0, $BodyBytes.Length)
    }
    $Stream.Flush()
}

function Read-HttpRequest {
    param([System.IO.Stream]$Stream)

    $Buffer = New-Object System.Collections.Generic.List[byte]
    $Chunk = New-Object byte[] 8192
    $HeaderEnd = -1

    while ($HeaderEnd -lt 0) {
        $Read = $Stream.Read($Chunk, 0, $Chunk.Length)
        if ($Read -le 0) { return $null }
        for ($i = 0; $i -lt $Read; $i++) { $Buffer.Add($Chunk[$i]) }
        $Arr = $Buffer.ToArray()
        for ($i = 0; $i -le $Arr.Length - 4; $i++) {
            if ($Arr[$i] -eq 13 -and $Arr[$i+1] -eq 10 -and $Arr[$i+2] -eq 13 -and $Arr[$i+3] -eq 10) {
                $HeaderEnd = $i
                break
            }
        }
    }

    $AllBytes = $Buffer.ToArray()
    $HeaderStr = [System.Text.Encoding]::ASCII.GetString($AllBytes, 0, $HeaderEnd)
    $Lines = $HeaderStr -split "`r`n"
    $ReqParts = $Lines[0] -split " "
    $Method = $ReqParts[0]
    $RawPath = if ($ReqParts.Length -gt 1) { $ReqParts[1] } else { "/" }
    $PathOnly = ($RawPath -split "\?")[0]

    $ContentLength = 0
    for ($i = 1; $i -lt $Lines.Length; $i++) {
        if ($Lines[$i] -match "^Content-Length:\s*(\d+)") {
            $ContentLength = [int]$Matches[1]
        }
    }

    $BodyStart = $HeaderEnd + 4
    $BodyList = New-Object System.Collections.Generic.List[byte]
    for ($i = $BodyStart; $i -lt $AllBytes.Length; $i++) {
        $BodyList.Add($AllBytes[$i])
    }

    while ($BodyList.Count -lt $ContentLength) {
        $Read = $Stream.Read($Chunk, 0, [Math]::Min($Chunk.Length, $ContentLength - $BodyList.Count))
        if ($Read -le 0) { break }
        for ($i = 0; $i -lt $Read; $i++) { $BodyList.Add($Chunk[$i]) }
    }

    return [PSCustomObject]@{
        Method = $Method
        Path   = [System.Uri]::UnescapeDataString($PathOnly.TrimStart("/"))
        Body   = [System.Text.Encoding]::UTF8.GetString($BodyList.ToArray())
    }
}

$Listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
$Listener.Start()

$Url = "http://127.0.0.1:$Port/"
Write-Host "June Williams's Family Recipe Book is running at $Url" -ForegroundColor Green
Write-Host "Keep this window open while using the recipe book. Press Ctrl+C to stop." -ForegroundColor Yellow

if (-not $NoBrowser) {
    Start-Process $Url
}

$FullRoot = [System.IO.Path]::GetFullPath($RootDir)

try {
    while ($true) {
        $Client = $Listener.AcceptTcpClient()
        try {
            $Client.ReceiveTimeout = 10000
            $Stream = $Client.GetStream()
            $Req = Read-HttpRequest -Stream $Stream
            if ($null -eq $Req) { continue }

            $RelPath = $Req.Path

            if ($RelPath -eq "api/data" -and $Req.Method -eq "GET") {
                $Json = if (Test-Path $DataFile) {
                    [System.IO.File]::ReadAllText($DataFile, [System.Text.Encoding]::UTF8)
                } else {
                    '{"version":1,"cards":{},"customRecipes":[]}'
                }
                Send-HttpResponse -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -BodyBytes ([System.Text.Encoding]::UTF8.GetBytes($Json))
                continue
            }

            if ($RelPath -eq "api/data" -and $Req.Method -eq "POST") {
                [System.IO.File]::WriteAllText($DataFile, $Req.Body, [System.Text.UTF8Encoding]::new($false))
                Send-HttpResponse -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -BodyBytes ([System.Text.Encoding]::UTF8.GetBytes('{"ok":true}'))
                continue
            }

            if ($RelPath -eq "api/upload-photo" -and $Req.Method -eq "POST") {
                $Obj = $Req.Body | ConvertFrom-Json
                $BaseName = [System.IO.Path]::GetFileNameWithoutExtension($Obj.filename) -replace '[^a-zA-Z0-9_-]', '_'
                if (-not $BaseName) { $BaseName = "recipe" }
                $Stamp = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                $OutName = "${BaseName}_${Stamp}.jpg"
                $OutPath = Join-Path $UploadsDir $OutName
                $ImgBytes = [System.Convert]::FromBase64String($Obj.dataBase64)
                [System.IO.File]::WriteAllBytes($OutPath, $ImgBytes)
                $RespJson = (@{ ok = $true; path = "added-photos/$OutName" } | ConvertTo-Json -Compress)
                Send-HttpResponse -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType "application/json; charset=utf-8" -BodyBytes ([System.Text.Encoding]::UTF8.GetBytes($RespJson))
                continue
            }

            if ([string]::IsNullOrWhiteSpace($RelPath)) {
                $RelPath = "index.html"
            }

            $FullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $RelPath))
            if (-not $FullPath.StartsWith($FullRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
                Send-HttpResponse -Stream $Stream -StatusCode 403 -StatusText "Forbidden" -ContentType "text/plain" -BodyBytes ([System.Text.Encoding]::UTF8.GetBytes("Forbidden"))
                continue
            }

            if (Test-Path $FullPath -PathType Leaf) {
                $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
                $Mime = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
                $Bytes = [System.IO.File]::ReadAllBytes($FullPath)
                Send-HttpResponse -Stream $Stream -StatusCode 200 -StatusText "OK" -ContentType $Mime -BodyBytes $Bytes
            } else {
                Send-HttpResponse -Stream $Stream -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain" -BodyBytes ([System.Text.Encoding]::UTF8.GetBytes("Not Found"))
            }
        } catch {
            Write-Host "Request error: $_" -ForegroundColor Red
        } finally {
            $Client.Close()
        }
    }
} finally {
    $Listener.Stop()
}
