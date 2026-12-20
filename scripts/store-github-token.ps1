# Stores a GitHub personal access token in Windows Credential Manager
# through Git Credential Manager, without echoing the token to the screen,
# the chat, or your shell history.
#
# Run it yourself in a PowerShell window from the project folder:
#   powershell -ExecutionPolicy Bypass -File .\scripts\store-github-token.ps1

$username = Read-Host "GitHub username"
$secure   = Read-Host "Paste your GitHub token (input is hidden)" -AsSecureString

$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    $payload = "protocol=https`nhost=github.com`nusername=$username`npassword=$token`n"
    $payload | git credential-manager-core store
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Token stored in Windows Credential Manager for github.com." -ForegroundColor Green
    } else {
        Write-Host "Something went wrong (exit code $LASTEXITCODE)." -ForegroundColor Red
    }
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    Remove-Variable token -ErrorAction SilentlyContinue
}
