$ErrorActionPreference = 'Stop'
if (!(Test-Path 'package.json')) { throw 'Jalankan dari folder website yang berisi package.json.' }
npm.cmd install --save-exact 'tesseract.js@6' '@tesseract.js-data/eng@1'
if ($LASTEXITCODE -ne 0) { throw 'Instalasi OCR gagal.' }
$target = 'public/ocr'
New-Item -ItemType Directory -Force "$target/core", "$target/lang" | Out-Null
Copy-Item 'node_modules/tesseract.js/dist/worker.min.js','node_modules/tesseract.js/dist/tesseract.min.js' $target
$corePath = node -p "require('path').dirname(require.resolve('tesseract.js-core/package.json',{paths:[require.resolve('tesseract.js')]}))"
Copy-Item "$corePath/*.wasm.js","$corePath/*.wasm" "$target/core"
$model = Get-ChildItem -Recurse 'node_modules/@tesseract.js-data/eng' -Filter eng.traineddata.gz | Sort-Object Length | Select-Object -First 1
if (!$model) {throw 'Model bahasa OCR tidak ditemukan.'}
Copy-Item $model.FullName "$target/lang/eng.traineddata.gz"
Write-Output 'Aset siap. Sertakan public/ocr, package.json dan package-lock.json saat commit.'
