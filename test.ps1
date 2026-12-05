# test.ps1 — simple end-to-end test for gallcom API
# Run from project root:  powershell -ExecutionPolicy Bypass -File test.ps1
# Requires the server running on http://localhost:3000 and you already logged in
# (a cookies.txt must exist in this folder from your login step).

$ErrorActionPreference = "Stop"
$Base = "http://localhost:3000"

# --- 0. Make sure we're logged in ---
if (-not (Test-Path "cookies.txt")) {
  Write-Host "No cookies.txt found. Registering a fresh user..." -ForegroundColor Yellow
  $email = "user$(Get-Random)@example.com"
  curl.exe -s -c cookies.txt -X POST "$Base/api/auth/register" `
    -H "Content-Type: application/json" `
    -d "{`"name`":`"Tester`",`"email`":`"$email`",`"password`":`"supersecret1`"}" | Out-Null
  Write-Host "Registered $email" -ForegroundColor Green
}

function Api {
  param([string]$Method, [string]$Path, [string]$Json, [string[]]$Form)
  $args = @("-s", "-b", "cookies.txt", "-X", $Method, "$Base$Path")
  if ($Json) { $args += @("-H", "Content-Type: application/json", "-d", $Json) }
  if ($Form) { foreach ($f in $Form) { $args += @("-F", $f) } }
  return (& curl.exe @args)
}

# --- A. Create root folder ---
Write-Host "`n[A] Creating root folder 'Photos'..." -ForegroundColor Cyan
$resp = Api POST "/api/folders" '{"name":"Photos"}'
Write-Host $resp
$FOLDER = ($resp | ConvertFrom-Json).folder.id
if (-not $FOLDER) { throw "Failed to create folder. Response: $resp" }
Write-Host "Folder id: $FOLDER" -ForegroundColor Green

# --- B. Duplicate name -> expect 409 ---
Write-Host "`n[B] Duplicate folder (expect 409)..." -ForegroundColor Cyan
$resp = Api POST "/api/folders" '{"name":"Photos"}'
Write-Host $resp
if ($resp -notmatch '409|already') { Write-Host "WARN: expected duplicate error" -ForegroundColor Yellow }

# --- C. Nested folder ---
Write-Host "`n[C] Nested folder '2026' inside Photos..." -ForegroundColor Cyan
$resp = Api POST "/api/folders" "{`"name`":`"2026`",`"parentId`":`"$FOLDER`"}"
Write-Host $resp

# --- D. List root folders ---
Write-Host "`n[D] Listing root folders..." -ForegroundColor Cyan
Api GET "/api/folders" | Write-Host

# --- E. Upload test.txt into Photos ---
Write-Host "`n[E] Uploading test.txt into Photos..." -ForegroundColor Cyan
if (-not (Test-Path "test.txt")) { "hello gallcom" | Out-File test.txt -Encoding ascii }
$resp = Api POST "/api/files" $null @("file=@test.txt", "folderId=$FOLDER")
Write-Host $resp
$FILE = ($resp | ConvertFrom-Json).file.id
if (-not $FILE) { throw "Upload failed. Response: $resp" }
Write-Host "File id: $FILE" -ForegroundColor Green

# --- F. Reject .exe ---
Write-Host "`n[F] Uploading evil.exe (expect 400)..." -ForegroundColor Cyan
"fake" | Out-File evil.exe -Encoding ascii
$resp = Api POST "/api/files" $null @("file=@evil.exe")
Write-Host $resp
if ($resp -notmatch '400|VALIDATION') { Write-Host "WARN: expected validation error" -ForegroundColor Yellow }

# --- G. Rename + list ---
Write-Host "`n[G] Renaming to renamed.txt + listing..." -ForegroundColor Cyan
Api PATCH "/api/files/$FILE" '{"name":"renamed.txt"}' | Write-Host
Api GET "/api/files?folderId=$FOLDER" | Write-Host

# --- H. Download ---
Write-Host "`n[H] Downloading file (expect 'hello gallcom')..." -ForegroundColor Cyan
Api GET "/api/files/$FILE/download" | Write-Host

# --- I. Ownership check with second user ---
Write-Host "`n[I] Second user tries to download (expect 404)..." -ForegroundColor Cyan
$email2 = "other$(Get-Random)@example.com"
curl.exe -s -c cookies2.txt -X POST "$Base/api/auth/register" `
  -H "Content-Type: application/json" `
  -d "{`"name`":`"Other`",`"email`":`"$email2`",`"password`":`"supersecret1`"}" | Out-Null
$resp = (& curl.exe -s -b cookies2.txt "$Base/api/files/$FILE/download")
Write-Host $resp
if ($resp -match 'hello gallcom') { Write-Host "FAIL: other user could read the file!" -ForegroundColor Red }

# --- J. Delete folder (cascade) ---
Write-Host "`n[J] Deleting folder (cascade)..." -ForegroundColor Cyan
Api DELETE "/api/folders/$FOLDER" | Write-Host
Write-Host "Listing files in deleted folder (expect empty):" -ForegroundColor Cyan
Api GET "/api/files?folderId=$FOLDER" | Write-Host

Write-Host "`nDone." -ForegroundColor Green