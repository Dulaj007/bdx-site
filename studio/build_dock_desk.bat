@echo off
rem Builds DockDesk.exe with the compiler that comes with Windows.
"%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /r:System.Windows.Forms.dll /r:System.Drawing.dll /out:"%~dp0DockDesk.exe" "%~dp0DockDesk.cs"
