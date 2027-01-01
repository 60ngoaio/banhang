# Bộ cài phần mềm in của Sổ Quầy. App điền link, mã cài đặt và mã nguồn vào các chỗ có hai gạch dưới rồi đưa cho file .cmd tải về chạy.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }
$nguon = @'
__NGUON__
'@
try {
  $thu = Join-Path $env:LOCALAPPDATA 'SoQuayIn'
  $exe = Join-Path $thu 'SoQuayIn.exe'
  New-Item -ItemType Directory -Force $thu | Out-Null
  Write-Host '1/3 Chuẩn bị phần mềm in...'
  Get-Process SoQuayIn -ErrorAction SilentlyContinue | Stop-Process -Force
  for ($i = 0; (Test-Path $exe) -and $i -lt 20; $i++) { try { Remove-Item $exe -Force } catch { Start-Sleep -Milliseconds 250 } }
  Add-Type -TypeDefinition $nguon -Language CSharp -IgnoreWarnings -OutputAssembly $exe -OutputType WindowsApplication -ReferencedAssemblies System.Core, System.Drawing, System.Windows.Forms, System.Web.Extensions, System.Security
  Write-Host '2/3 Kết nối với Sổ Quầy...'
  $loi = (& $exe --ghep '__LINK__' '__MA__' | Out-String).Trim()
  if ($LASTEXITCODE -ne 0) { throw $loi }
  Write-Host '3/3 Khởi động...'
  Start-Process $exe
  Write-Host ''
  Write-Host 'XONG. Bạn đóng cửa sổ này và quay lại trang Máy in để chọn máy in.' -ForegroundColor Green
} catch {
  Write-Host ''
  Write-Host ('CHƯA CÀI ĐƯỢC: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host 'Bạn chụp màn hình này lại để được hỗ trợ.'
}
