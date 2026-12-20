# Creates Stripe Product + Price + Payment Link for each package in stripe-packages.json
# Pure ASCII script: Arabic names come from the UTF-8 JSON file (see agent.md gotchas).
# Output: stripe-links-result.txt  (lines: "<pkg>:<mode>=<url>")

$ErrorActionPreference = 'Stop'

$key = (Get-Content -LiteralPath "$env:TEMP\opencode\stripe.key" -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
$contentType = 'application/x-www-form-urlencoded'

$pkgs = Get-Content -LiteralPath 'stripe-packages.json' -Raw -Encoding UTF8 | ConvertFrom-Json
$results = New-Object System.Collections.Generic.List[string]

$redirect = [uri]::EscapeDataString('https://northstars.my/booking-confirmed.html?session_id={CHECKOUT_SESSION_ID}')

function New-Link {
  param($pkgId, $productId, $amountMyr, $mode)
  $cents = [int]($amountMyr * 100)
  $priceBody = "product=$productId&currency=myr&unit_amount=$cents"
  $price = Invoke-RestMethod -Uri 'https://api.stripe.com/v1/prices' -Method Post -Headers $headers -ContentType $contentType -Body $priceBody

  $meta = [uri]::EscapeDataString("$pkgId" + ':' + $mode)
  $linkBody = "line_items[0][price]=$($price.id)&line_items[0][quantity]=1&metadata[package_id]=$meta&after_completion[type]=redirect&after_completion[redirect][url]=$redirect"
  $link = Invoke-RestMethod -Uri 'https://api.stripe.com/v1/payment_links' -Method Post -Headers $headers -ContentType $contentType -Body $linkBody
  $results.Add("$pkgId" + ':' + $mode + '=' + $link.url)
  Write-Output ("  " + $pkgId + ':' + $mode + " -> " + $link.url)
}

foreach ($p in $pkgs) {
  Write-Output ("Creating: " + $p.pkg + " (" + $p.amount + " MYR)")

  $name = [uri]::EscapeDataString($p.name)
  $prodBody = "name=$name&metadata[package_id]=$($p.pkg)"
  $product = Invoke-RestMethod -Uri 'https://api.stripe.com/v1/products' -Method Post -Headers $headers -ContentType $contentType -Body $prodBody

  New-Link -pkgId $p.pkg -productId $product.id -amountMyr $p.amount -mode 'full'

  if ($p.amount -ge 1000) {
    $deposit = [math]::Round(($p.amount * 0.2) / 10) * 10
    New-Link -pkgId $p.pkg -productId $product.id -amountMyr $deposit -mode 'deposit'
  }
}

$results | Set-Content -LiteralPath 'stripe-links-result.txt' -Encoding ASCII
Write-Output ''
Write-Output ("DONE: " + $results.Count + " links written to stripe-links-result.txt")
