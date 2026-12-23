# Creates Stripe Product + Price + Payment Link for each package in stripe-packages.json
# Pure ASCII script: Arabic names come from the UTF-8 JSON file (see agent.md gotchas).
# Optional fields per entry: "shipping": true  -> adds address collection + flat shipping
#   options (RM 10 Malaysia / RM 30 international) and phone collection.
# Output: stripe-links-result.txt  (lines: "<pkg>:<mode>=<url>")
#
# -KeyFile points at the Stripe secret key to use. The store can live in its own
# Stripe account: pass that account's key file instead of the travel one.
param(
  [string]$KeyFile = "$env:TEMP\opencode\stripe.key"
)

$ErrorActionPreference = 'Stop'

$key = (Get-Content -LiteralPath $KeyFile -Raw).Trim()
$headers = @{ Authorization = "Bearer $key" }
$contentType = 'application/x-www-form-urlencoded'

$pkgs = Get-Content -LiteralPath 'stripe-packages.json' -Raw -Encoding UTF8 | ConvertFrom-Json
$results = New-Object System.Collections.Generic.List[string]

$redirect = [uri]::EscapeDataString('https://northstars.my/booking-confirmed.html?session_id={CHECKOUT_SESSION_ID}')

# Broad set of ship-to countries (Stripe requires an explicit list)
$shipCountries = @('MY','SA','AE','QA','KW','BH','OM','JO','EG','TR','SG','ID','TH','BN','PK','BD','IN','LK','CN','JP','KR','AU','NZ','GB','US','CA','DE','FR','NL','BE','IT','ES','SE','NO','DK','CH','AT','IE','PT','PL','ZA','BR','MX','PH','VN','HK','TW','KZ','UZ','MA','TN','DZ','LB','IQ','YE','SD','NG','KE','ET')

$redirectEnc = $redirect

function New-Link {
  param($pkgId, $productId, $amountMyr, $mode, $shipping)
  $cents = [int]($amountMyr * 100)
  $priceBody = "product=$productId&currency=myr&unit_amount=$cents"
  $price = Invoke-RestMethod -Uri 'https://api.stripe.com/v1/prices' -Method Post -Headers $headers -ContentType $contentType -Body $priceBody

  $meta = [uri]::EscapeDataString("$pkgId" + ':' + $mode)
  $linkBody = "line_items[0][price]=$($price.id)&line_items[0][quantity]=1&metadata[package_id]=$meta&after_completion[type]=redirect&after_completion[redirect][url]=$redirectEnc"

  if ($shipping) {
    # Rebuild the body with shipping fields (Stripe expects repeated indexed keys)
    $linkBody = "line_items[0][price]=$($price.id)&line_items[0][quantity]=1&metadata[package_id]=$meta&after_completion[type]=redirect&after_completion[redirect][url]=$redirectEnc"
    for ($i = 0; $i -lt $shipCountries.Count; $i++) {
      $linkBody += "&shipping_address_collection[allowed_countries][$i]=" + $shipCountries[$i]
    }
    $linkBody += '&phone_number_collection[enabled]=true'
    # Shipping rates pre-created in the Stripe account:
    #   shr_1UotoeRGnsR6KcrLDz89Qbew = Malaysia delivery RM 10
    #   shr_1UotoeRGnsR6KcrL6dYw4MOE = International shipping RM 30
    $linkBody += '&shipping_options[0][shipping_rate]=shr_1UotoeRGnsR6KcrLDz89Qbew'
    $linkBody += '&shipping_options[1][shipping_rate]=shr_1UotoeRGnsR6KcrL6dYw4MOE'
  }

  $link = Invoke-RestMethod -Uri 'https://api.stripe.com/v1/payment_links' -Method Post -Headers $headers -ContentType $contentType -Body $linkBody
  $results.Add("$pkgId" + ':' + $mode + '=' + $link.url)
  Write-Output ("  " + $pkgId + ':' + $mode + " -> " + $link.url)
}

foreach ($p in $pkgs) {
  Write-Output ("Creating: " + $p.pkg + " (" + $p.amount + " MYR)")

  $name = [uri]::EscapeDataString($p.name)
  $prodBody = "name=$name&metadata[package_id]=$($p.pkg)"
  $product = Invoke-RestMethod -Uri 'https://api.stripe.com/v1/products' -Method Post -Headers $headers -ContentType $contentType -Body $prodBody

  New-Link -pkgId $p.pkg -productId $product.id -amountMyr $p.amount -mode 'full' -shipping $p.shipping

  if ($p.amount -ge 1000) {
    $deposit = [math]::Round(($p.amount * 0.2) / 10) * 10
    New-Link -pkgId $p.pkg -productId $product.id -amountMyr $deposit -mode 'deposit' -shipping $false
  }
}

$results | Set-Content -LiteralPath 'stripe-links-result.txt' -Encoding ASCII
Write-Output ''
Write-Output ("DONE: " + $results.Count + " links written to stripe-links-result.txt")
