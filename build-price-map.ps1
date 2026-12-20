# Builds config:price_map for the Worker's dynamic Stripe checkout.
# Reads package prices from index.html (UTF-8) and stores the JSON in Workers KV.
# Run again whenever package prices change:  powershell -ExecutionPolicy Bypass -File build-price-map.ps1

$ErrorActionPreference = 'Stop'

$html = Get-Content -LiteralPath 'index.html' -Raw -Encoding UTF8
$countryNames = @{
  malaysia  = 'ماليزيا'
  thailand  = 'تايلاند'
  indonesia = 'إندونيسيا'
  singapore = 'سنغافورة'
  turkey    = 'تركيا'
  services  = 'خدمات إضافية'
}

$packages = [ordered]@{}
$names = [ordered]@{}

# Split the document by panel ids, then pair each <h3> with its following data-myr
$panelRegex = [regex]'(?s)<div[^>]*id="panel-([a-z]+)"[^>]*>(.*?)(?=<div class="tab-panel|<!-- ={10,}|</section>)'
foreach ($pm in $panelRegex.Matches($html)) {
  $country = $pm.Groups[1].Value
  $block = $pm.Groups[2].Value
  $pairRegex = [regex]'(?s)<h3[^>]*>(.*?)</h3>.*?data-myr="(\d+)"'
  $i = 0
  foreach ($m in $pairRegex.Matches($block)) {
    $title = ($m.Groups[1].Value -replace '<[^>]+>', '' -replace '\s+', ' ').Trim()
    $price = [int]$m.Groups[2].Value
    $id = "$country-$i"
    $packages[$id] = $price
    $names[$id] = $countryNames[$country] + ' · ' + $title
    $i++
  }
}

$seasons = @(
  @{ from = '12-15'; to = '01-10'; multiplier = 1.3 },
  @{ from = '2027-03-18'; to = '2027-03-25'; multiplier = 1.25 },
  @{ from = '05-25'; to = '06-10'; multiplier = 1.15 }
)

$addons = [ordered]@{ insurance = 120; 'room-upgrade' = 200; 'fast-track' = 80; photographer = 350; esim = 50 }

$map = [ordered]@{ packages = $packages; names = $names; addons = $addons; seasons = $seasons }
$json = $map | ConvertTo-Json -Depth 6 -Compress
[IO.File]::WriteAllText("$PWD\price_map.json", $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Output ("packages found: " + $packages.Count)
Write-Output $json.Substring(0, [Math]::Min(300, $json.Length))

# Store in Workers KV (credentials from Windows Credential Manager, never printed)
$email = 'cloudflare@northstars.my'
$key = (("protocol=https`nhost=api.cloudflare.com`n`n" | git credential-manager-core get) | Where-Object { $_ -like 'password=*' }) -replace '^password=', ''
$accountId = '8b68b0bca686504f41c713b6a7f5fed0'
$nsId = '99b19ad8234842c2a142a0f3a4e07624'
$headers = @{ 'X-Auth-Email' = $email; 'X-Auth-Key' = $key; 'Content-Type' = 'application/json; charset=utf-8' }
$url = "https://api.cloudflare.com/client/v4/accounts/$accountId/storage/kv/namespaces/$nsId/values/config:price_map"
$bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
$res = Invoke-WebRequest -Uri $url -Method PUT -Headers $headers -Body $bytes -UseBasicParsing
Write-Output ("KV stored: " + $res.StatusCode)
