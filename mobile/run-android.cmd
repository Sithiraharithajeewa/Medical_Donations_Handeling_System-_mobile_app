@echo off
setlocal

set SDK=C:\Users\LOQ\AppData\Local\Android\Sdk

if not exist "%SDK%" (
  echo Android SDK not found at %SDK%
  exit /b 1
)

set ANDROID_HOME=%SDK%
set ANDROID_SDK_ROOT=%SDK%
set PATH=%SDK%\platform-tools;%SDK%\emulator;%PATH%
set NODE_OPTIONS=--max-old-space-size=4096

cd /d "%~dp0"
node .\node_modules\expo\bin\cli start --android --clear
