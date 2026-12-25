#!/usr/bin/env bash

set -u

failed=0

empty_files=$(find docs -type f -name '*.md' -size 0 2>/dev/null || true)
if [ -n "$empty_files" ]; then
  echo "Empty markdown files:"
  echo "$empty_files"
  failed=1
fi

unstaged_docs=$(git diff --name-only -- docs)
if [ -n "$unstaged_docs" ]; then
  echo "Tracked documentation files with unstaged changes:"
  echo "$unstaged_docs"
  failed=1
fi

untracked_docs=$(git ls-files --others --exclude-standard -- docs)
if [ -n "$untracked_docs" ]; then
  echo "Documentation files not added:"
  echo "$untracked_docs"
  failed=1
fi

git status --short

if [ "$failed" -ne 0 ]; then
  echo "Docs check failed."
  exit 1
fi

echo "Docs check passed."
