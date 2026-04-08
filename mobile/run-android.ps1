$ErrorActionPreference = 'Stop'

$sdk = 'C:\Users\LOQ\AppData\Local\Android\Sdk'

if (-not (Test-Path $sdk)) {
  throw "Android SDK not found at $sdk"
}

$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
$env:PATH = "$sdk\platform-tools;$sdk\emulator;$env:PATH"
$env:NODE_OPTIONS = '--max-old-space-size=4096'

Set-Location $PSScriptRoot

node .\node_modules\expo\bin\cli start --android --clear
