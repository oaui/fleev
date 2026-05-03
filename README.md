# Fleev - REACT-Native period tracker

## Features
- Periodcycle calculation with delay and forecast
- Rooms
- Games
- Login / Register
- Alerts on Android

## Setup
1. `cd Fleev`
2. Run: `npm i`
3. `npx expo start`
4. Follow expo instructions

## Platforms
- iOS using expo
- Android using .apk

## How to build android .apk
1. `cd Fleev`
2. `npx eas-cli login`
3. To fix powershell bugs in VS code: `npx eas-cli build:configure`
4. Login: `npx eas-cli login`
5. APK: `npx eas-cli build -p android --profile preview`
6. [Optional]: `npx eas-cli build -p android --profile production`
