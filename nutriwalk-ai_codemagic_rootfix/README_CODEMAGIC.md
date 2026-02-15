# Codemagic detection fix (GitHub integration)

Codemagic will show **"No configuration file found"** until:
1) `codemagic.yaml` exists in the **repository root** (same level as `app/` and `backend/`)
2) It is **committed and pushed** to the **same branch** you selected in Codemagic scanning UI.

Codemagic docs: the file **must** be named `codemagic.yaml` and be in the repository root.

## Verify locally (before pushing)
From repo root:
```bash
ls -la codemagic.yaml
git status
git diff --name-only --cached
```

## Verify in the branch you are scanning
```bash
git rev-parse --abbrev-ref HEAD
git ls-tree -r HEAD --name-only | grep -n '^codemagic.yaml$'
```

If the last command prints nothing, you are not on the right branch OR the file is not committed.

## Commit + push
```bash
git add codemagic.yaml
git commit -m "Add Codemagic workflows"
git push
```

## If still not detected
- In Codemagic UI, select the correct branch and press **Check for configuration file** again.
- Make sure the filename is exactly: `codemagic.yaml` (lowercase, latin letters).
