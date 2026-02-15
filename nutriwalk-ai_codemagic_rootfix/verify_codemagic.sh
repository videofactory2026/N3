#!/usr/bin/env bash
set -euo pipefail

echo "Branch:"
git rev-parse --abbrev-ref HEAD

echo ""
echo "Does codemagic.yaml exist at repo root?"
if [[ -f "codemagic.yaml" ]]; then
  echo "✅ codemagic.yaml present"
else
  echo "❌ codemagic.yaml missing at repo root"
  exit 1
fi

echo ""
echo "Is codemagic.yaml committed in HEAD?"
if git ls-tree -r HEAD --name-only | grep -q '^codemagic.yaml$'; then
  echo "✅ codemagic.yaml is in HEAD commit"
else
  echo "❌ codemagic.yaml NOT committed in HEAD"
  echo "Run: git add codemagic.yaml && git commit -m 'Add Codemagic workflows' && git push"
  exit 2
fi

echo ""
echo "Remote contains latest commit?"
git log -1 --oneline
echo "✅ Local looks good. Now ensure Codemagic scans THIS branch."
