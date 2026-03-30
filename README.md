# F5 Cafe Billing Application

A lightweight, local-first billing system designed for snack shops and small cafes.

## Features
- **Daily Billing**: Fast and interactive item selection.
- **Monthly Reports**: Filter and view sales by month.
- **Local Storage**: All data stays on your computer (no internet required).
- **Settings**: Customize shop name, manager name, and item prices.
- **Export**: Export all your data to CSV (Excel) format.

## How to Run (Recommended)
1. Double-click the **`start_server.bat`** file in the project folder.
2. Your browser will automatically open to `http://localhost:3000`.

Alternatively, if you're using a terminal:
```bash
node server.js
```

## How to convert to EXE (Desktop App)
To make this a standalone application, you can use **Nativefier**:

1. Install Node.js (if you haven't already).
2. Open terminal and run:
   ```bash
   npm install -g nativefier
   ```
3. Run the following command:
   ```bash
   nativefier --name "F5 Cafe" "http://localhost:3000" --icon icon.ico --single-instance
   ```
4. This will create a folder with `F5 Cafe.exe`.

## Important Note
Since this app uses `localStorage`, your data is tied to your browser. **Do not clear your browser's site data/cache** for this page or you will lose your records. Use the "Export Data" button regularly to keep backups.
