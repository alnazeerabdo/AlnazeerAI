# ============================================================
#  إنشاء مقال جديد في مدونة النذير
#  الاستخدام:
#  .\new-post.ps1 -Title "عنوان المقال" -Slug "english-slug" -Description "وصف المقال" -Tags "وسم1","وسم2"
# ============================================================

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true, HelpMessage = "عنوان المقال")]
  [string]$Title,

  [Parameter(Mandatory = $true, HelpMessage = "الرابط بالإنجليزية، مثل: ai-agents-for-small-business")]
  [string]$Slug,

  [Parameter(Mandatory = $true, HelpMessage = "وصف المقال لمحركات البحث")]
  [string]$Description,

  [string]$Category = "الذكاء الاصطناعي",

  [string[]]$Tags = @(),

  [datetime]$Date = (Get-Date),

  [string]$Image = ""
)

$ErrorActionPreference = "Stop"

$Title = ($Title -replace "\s+", " ").Trim()
$Description = ($Description -replace "\s+", " ").Trim()
$Slug = $Slug.Trim().ToLowerInvariant()

if ([string]::IsNullOrWhiteSpace($Title)) { throw "العنوان مطلوب." }
if ([string]::IsNullOrWhiteSpace($Description)) { throw "الوصف مطلوب." }
if ($Slug -notmatch '^[a-z0-9]+(?:-[a-z0-9]+)*$') {
  throw "الرابط يجب أن يحتوي أحرفاً إنجليزية صغيرة وأرقاماً وشرطات فقط، مثل: ai-agents-for-small-business"
}

$Root = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
$PostsDir = Join-Path $Root "_posts"
if (-not (Test-Path $PostsDir)) {
  New-Item -ItemType Directory -Path $PostsDir | Out-Null
}

$FileName = "{0}-{1}.md" -f $Date.ToString("yyyy-MM-dd"), $Slug
$FilePath = Join-Path $PostsDir $FileName
if (Test-Path $FilePath) {
  throw "الملف موجود بالفعل: $FilePath"
}

function YamlQuote([string]$Value) {
  return "'" + ($Value -replace "'", "''") + "'"
}

$YamlTitle = YamlQuote $Title
$YamlDescription = YamlQuote $Description
$YamlCategory = YamlQuote $Category

$TagYaml = if ($Tags.Count -gt 0) {
  "[" + (($Tags | ForEach-Object { YamlQuote $_ }) -join ", ") + "]"
} else {
  "[]"
}

$ImageLine = if ([string]::IsNullOrWhiteSpace($Image)) {
  "# image: '/images/blog/example.webp'"
} else {
  "image: " + (YamlQuote $Image)
}

$DateValue = $Date.ToString("yyyy-MM-dd HH:mm:ss")

$FrontMatter = @"
---
layout: post
title: $YamlTitle
slug: '$Slug'
description: $YamlDescription
date: $DateValue
category: $YamlCategory
tags: $TagYaml
$ImageLine
# key_takeaways:
#   - 'النقطة الأولى'
#   - 'النقطة الثانية'
# faq:
#   - q: 'السؤال الأول؟'
#     a: 'الجواب المختصر.'
---

"@

$Body = @'
## لماذا هذا الموضوع مهم؟

اكتب مقدمة قصيرة تجيب فيها على سؤال القارئ مباشرة، وتشرح لماذا يستحق هذا الموضوع وقته.

## الفكرة الأساسية

اشرح الفكرة هنا في فقرتين قصيرتين. استخدم **التأكيد** على الجمل المهمة، وأضف مثالاً من واقع الأعمال.

## خطوات عملية

1. الخطوة الأولى: حدّد المشكلة بدقة.
2. الخطوة الثانية: اكتب العملية كما تشرحها لموظف جديد.
3. الخطوة الثالثة: ابدأ بنطاق صغير وقِس النتيجة.

## أخطاء شائعة

- البدء بالأداة قبل وضوح العملية.
- محاولة أتمتة كل شيء في مرة واحدة.
- إهمال مراجعة الردود في أول أسبوعين.

## الخلاصة

لخّص ما يجب أن يفعله القارئ بعد قراءة المقال، وادعُه لخطوة واحدة واضحة.

> نصيحة: أضف رابطاً داخلياً واحداً على الأقل إلى صفحة خدمة أو مقال آخر.
'@

$Content = $FrontMatter + $Body + "`r`n"
[System.IO.File]::WriteAllText($FilePath, $Content, (New-Object System.Text.UTF8Encoding($false)))

Write-Host ""
Write-Host "تم إنشاء المقال بنجاح:" -ForegroundColor Green
Write-Host "  $FilePath"
Write-Host ""
Write-Host "الخطوات التالية:"
Write-Host "  1. افتح الملف واكتب المحتوى."
Write-Host "  2. ضع صورة الغلاف في images/blog إن أردت، ثم أضف مسارها في الحقل image."
Write-Host "  3. راجع العنوان والوصف والوسوم."
Write-Host "  4. انشر التغييرات بالأوامر:"
Write-Host "       git add ."
Write-Host "       git commit -m 'Add new blog post'"
Write-Host "       git push"
Write-Host ""
Write-Host "رابط المقال بعد النشر سيكون:"
Write-Host "  https://alnazeer.me/blog/$Slug/" -ForegroundColor Yellow
