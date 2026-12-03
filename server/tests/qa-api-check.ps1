param(
  [string]$BaseUrl = "http://localhost:5000/api/v1"
)

$ErrorActionPreference = "Stop"
$results = @()

function Record-Test($Name, $Passed, $Detail) {
  $script:results += [PSCustomObject]@{
    Test = $Name
    Status = if ($Passed) { "PASS" } else { "FAIL" }
    Detail = $Detail
  }
}

function New-LoggedInSession($Email, $Password) {
  $sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $body = @{ email = $Email; password = $Password } | ConvertTo-Json
  $resp = Invoke-RestMethod -Uri "$BaseUrl/auth/login" -Method POST -Body $body -ContentType "application/json" -WebSession $sess
  $csrf = ($sess.Cookies.GetCookies("http://localhost:5000") | Where-Object { $_.Name -eq "cms_csrf_token" }).Value
  return @{ Session = $sess; Csrf = $csrf; User = $resp.data.user }
}

# 1. Health check
try {
  $h = Invoke-RestMethod -Uri "$BaseUrl/health" -Method GET
  Record-Test "Health & Atlas Connection" ($h.success -and $h.data.database -eq "connected") "DB: $($h.data.databaseName), Currency: $($h.data.currency)"
} catch {
  Record-Test "Health & Atlas Connection" $false $_.Exception.Message
}

# 2. Unauthenticated /auth/me must return 401
try {
  Invoke-RestMethod -Uri "$BaseUrl/auth/me" -Method GET | Out-Null
  Record-Test "Unauthenticated /auth/me Blocked (401)" $false "Expected 401 but succeeded"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Record-Test "Unauthenticated /auth/me Blocked (401)" ($code -eq 401) "HTTP $code"
}

# 3. Student login & RBAC denial on Admin routes (403)
$studentCtx = New-LoggedInSession -Email "student.demo@university.edu.pk" -Password "CampusPass123!"
Record-Test "Student Login & Session" ($studentCtx.User.role -eq "STUDENT") "Reg: $($studentCtx.User.studentProfile.registrationNumber)"

foreach ($adminRoute in @("/students", "/hostels", "/dashboard/hostel", "/dashboard/academic")) {
  try {
    Invoke-RestMethod -Uri "$BaseUrl$adminRoute" -Method GET -WebSession $studentCtx.Session | Out-Null
    Record-Test "Student Denied GET $adminRoute (403)" $false "Student was able to access admin route"
  } catch {
    $code = $_.Exception.Response.StatusCode.value__
    Record-Test "Student Denied GET $adminRoute (403)" ($code -eq 403) "HTTP $code"
  }
}

# 4. CSRF check on mutating endpoint without X-CSRF-Token (403)
try {
  $patchBody = @{ phone = "+92-300-1112233" } | ConvertTo-Json
  Invoke-RestMethod -Uri "$BaseUrl/students/me" -Method PATCH -Body $patchBody -ContentType "application/json" -WebSession $studentCtx.Session | Out-Null
  Record-Test "Missing CSRF Header Rejected (403)" $false "Expected 403 without X-CSRF-Token"
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Record-Test "Missing CSRF Header Rejected (403)" ($code -eq 403) "HTTP $code"
}

# 5. Valid PATCH /students/me with X-CSRF-Token
try {
  $patchBody = @{ phone = "+92-300-1112233" } | ConvertTo-Json
  $updated = Invoke-RestMethod -Uri "$BaseUrl/students/me" -Method PATCH -Body $patchBody -Headers @{ "X-CSRF-Token" = $studentCtx.Csrf } -ContentType "application/json" -WebSession $studentCtx.Session
  Record-Test "Student Self-Profile PATCH with CSRF" ($updated.success -and $updated.data.student.phone -eq "+92-300-1112233") "Updated phone: $($updated.data.student.phone)"
} catch {
  Record-Test "Student Self-Profile PATCH with CSRF" $false $_.Exception.Message
}

# 6. Hostel Admin & Academic Admin login checks
try {
  $hAdmin = New-LoggedInSession -Email "hostel.admin@university.edu.pk" -Password "CampusPass123!"
  $hDash = Invoke-RestMethod -Uri "$BaseUrl/dashboard/hostel" -Method GET -WebSession $hAdmin.Session
  Record-Test "Hostel Admin Login & Dashboard" ($hAdmin.User.role -eq "HOSTEL_ADMIN" -and $hDash.success) "Total Hostels: $($hDash.data.metrics.totalHostels)"
} catch {
  Record-Test "Hostel Admin Login & Dashboard" $false $_.Exception.Message
}

try {
  $aAdmin = New-LoggedInSession -Email "academic.admin@university.edu.pk" -Password "CampusPass123!"
  $aDash = Invoke-RestMethod -Uri "$BaseUrl/dashboard/academic" -Method GET -WebSession $aAdmin.Session
  Record-Test "Academic Admin Login & Dashboard" ($aAdmin.User.role -eq "ACADEMIC_ADMIN" -and $aDash.success) "Total Students: $($aDash.data.metrics.totalStudents)"
} catch {
  Record-Test "Academic Admin Login & Dashboard" $false $_.Exception.Message
}

$results | Format-Table -AutoSize