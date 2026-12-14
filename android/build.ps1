# Ejecución desde la raíz del repositorio tras npm run build.
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Test-Path dist/index.html)) {throw 'Primero ejecuta npm run build'}
$env:JAVA_HOME=if ($env:JAVA_HOME) {$env:JAVA_HOME} else {'C:\Program Files\Android\Android Studio\jbr'}
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$tools=Join-Path $env:ANDROID_HOME 'build-tools\36.0.0'
$android=Join-Path $env:ANDROID_HOME 'platforms\android-35\android.jar'
function Confirm-AndroidBuildStep {if($LASTEXITCODE -ne 0){throw "Fallo de Android, código $LASTEXITCODE"}}
$root=(Get-Location).Path
$build=Join-Path $root 'build'
$sign=Join-Path $root 'local'
New-Item -ItemType Directory -Force -Path "$build\res\drawable-nodpi","$build\classes","$sign" | Out-Null
Copy-Item public/sumaq.png "$build\res\drawable-nodpi\sumaq.png" -Force
& "$tools\aapt2.exe" compile --dir "$build\res" -o "$build\compiled.zip"
Confirm-AndroidBuildStep
& "$tools\aapt2.exe" link --manifest android/AndroidManifest.xml -I $android -A dist -o "$build\base.apk" "$build\compiled.zip" -0 woff2 -0 webp -0 pdf
Confirm-AndroidBuildStep
& "$env:JAVA_HOME\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 -classpath $android -d "$build\classes" android/MainActivity.java
Confirm-AndroidBuildStep
$classFiles=(Get-ChildItem "$build\classes" -Recurse -File -Filter *.class).FullName
& "$tools\d8.bat" --release --lib $android --min-api 26 --output $build $classFiles
Confirm-AndroidBuildStep
Push-Location $build
try {& "$env:JAVA_HOME\bin\jar.exe" uf base.apk classes.dex; Confirm-AndroidBuildStep} finally {Pop-Location}
& "$tools\zipalign.exe" -f -p 4 "$build\base.apk" "$build\aligned.apk"
Confirm-AndroidBuildStep
$ks=Join-Path $sign 'sumaq.jks'
$secret=Join-Path $sign 'firma.secret'
if(!(Test-Path $ks)){
    $bytes=New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $env:SUMAQ_SIGN=[Convert]::ToBase64String($bytes)
    ConvertTo-SecureString $env:SUMAQ_SIGN -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $secret
    & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -alias sumaq -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12 -keystore $ks -storepass:env SUMAQ_SIGN -dname "CN=Sumaq IPERC, OU=Proyecto academico, C=PE"
    Confirm-AndroidBuildStep
}else{
    $s=Get-Content $secret | ConvertTo-SecureString
    $env:SUMAQ_SIGN=([System.Net.NetworkCredential]::new('firma',$s)).Password
}
try {
    & "$tools\apksigner.bat" sign --ks $ks --ks-pass env:SUMAQ_SIGN --ks-key-alias sumaq --out "$build\Sumaq-IPERC.apk" "$build\aligned.apk"
    Confirm-AndroidBuildStep
}finally{Remove-Item Env:SUMAQ_SIGN}
& "$tools\apksigner.bat" verify --verbose --print-certs "$build\Sumaq-IPERC.apk"
Confirm-AndroidBuildStep
Get-FileHash "$build\Sumaq-IPERC.apk"
