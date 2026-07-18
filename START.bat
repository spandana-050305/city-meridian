@echo off
title City Meridian - Smart Menu
echo.
echo  Starting City Meridian Smart Menu...
echo.
echo  Login (restaurant owner):  http://localhost:5173
echo  Customer menu:             http://localhost:5173/r/city-meridian
echo.
echo  Email:     owner@citymeridian.com
echo  Password:  meridian123
echo.
echo  Opening firewall for phone access (QR code scanning)...
netsh advfirewall firewall add rule name="City Meridian Menu" protocol=TCP dir=in localport=5173 action=allow >nul 2>&1
echo  Press Ctrl+C to stop.
echo.
node start.js
pause
