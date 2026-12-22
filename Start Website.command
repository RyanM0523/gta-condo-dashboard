#!/bin/bash
# Double-click this file on a Mac to start the website.
cd "$(dirname "$0")" || exit 1

# Common Node.js locations, in case they are not on the PATH
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"

finish() {
  echo
  read -r -p "Press Return to close."
  exit "$1"
}

ready_made() {
  echo "Opening the ready-made copy instead."
  open "dist/index.html"
  finish 0
}

if [ ! -f package.json ]; then
  echo "The website files are not next to this file."
  echo "Keep this file inside the gta-condo-dashboard folder and open it from there."
  finish 1
fi

node_ok() {
  command -v npm >/dev/null 2>&1 &&
    node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)?0:1)' 2>/dev/null
}

if ! node_ok; then
  echo "Node.js is missing or too old."
  echo "To run the React version, install the LTS version from https://nodejs.org"
  echo "and then open this file again."
  echo
  ready_made
fi

# npm writes this file last, so it is only there after a complete install
# and the second check catches packages added by an update.
packages_ok() {
  [ -f node_modules/.package-lock.json ] &&
    node -e "const p=require('./package.json');process.exit(Object.keys({...p.dependencies,...p.devDependencies}).every(d=>require('fs').existsSync('node_modules/'+d))?0:1)"
}
if ! packages_ok; then
  echo "Downloading what the website needs. This only happens on the first run or after an update."
  echo
  if ! npm ci --no-fund --no-audit; then
    echo
    echo "The download failed. Check your internet connection and try again."
    ready_made
  fi
fi

echo
echo "Starting the website. It will open in your browser."
echo "Keep this window open while you use it. Close it to stop the website."
echo
node node_modules/vite/bin/vite.js --open || finish 1
