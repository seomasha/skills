#!/usr/bin/env bash
# Claude Code status line script — colorful with emojis

input=$(cat)

# ANSI color codes
RESET="\033[0m"
BOLD="\033[1m"
CYAN="\033[36m"
YELLOW="\033[33m"
GREEN="\033[32m"
BLUE="\033[34m"
MAGENTA="\033[35m"
RED="\033[31m"
DIM="\033[2m"

# Separator
SEP="${DIM} | ${RESET}"

# Model
model=$(echo "$input" | jq -r '.model.display_name // "unknown"')

# Current folder (basename of cwd)
cwd=$(echo "$input" | jq -r '.cwd // .workspace.current_dir // ""')
folder=$(basename "$cwd")

# Git branch (skip optional locks to be safe)
git_branch=""
if [ -n "$cwd" ] && [ -d "$cwd/.git" ] || git -C "$cwd" rev-parse --git-dir > /dev/null 2>&1; then
  git_branch=$(git -C "$cwd" symbolic-ref --short HEAD 2>/dev/null || git -C "$cwd" rev-parse --short HEAD 2>/dev/null)
fi

# Context remaining
# Same math as /context: tokens in the last request / window size.
# (remaining_percentage measures against a smaller limit, so it disagrees with /context.)
remaining=$(echo "$input" | jq -r '.context_window as $c | ($c.current_usage // empty) as $u
  | 100 - (($u.input_tokens + $u.cache_creation_input_tokens + $u.cache_read_input_tokens) * 100 / $c.context_window_size)')

# Session duration — tracked via a temp file keyed to session_id
session_id=$(echo "$input" | jq -r '.session_id // ""')
if [ -n "$session_id" ]; then
  session_file="/tmp/claude_session_start_${session_id}"
  if [ ! -f "$session_file" ]; then
    date +%s > "$session_file"
  fi
  start_ts=$(cat "$session_file")
  now_ts=$(date +%s)
  elapsed=$(( now_ts - start_ts ))
  duration_h=$(( elapsed / 3600 ))
  duration_m=$(( (elapsed % 3600) / 60 ))
  duration_s=$(( elapsed % 60 ))
  if [ "$duration_h" -gt 0 ]; then
    duration=$(printf "%dh%02dm" "$duration_h" "$duration_m")
  else
    duration=$(printf "%dm%02ds" "$duration_m" "$duration_s")
  fi
else
  duration="--"
fi

# Money spent — Claude Code's own running total, so it is right for every model
cost=$(echo "$input" | jq -r '.cost.total_cost_usd // 0' | awk '{ printf "%.2f", $1 }')

# Build colorful status line
line=""

# 🤖 Model — cyan
line="${line}${CYAN}${BOLD}🤖 ${model}${RESET}"

# 📁 Folder — yellow
line="${line}${SEP}${YELLOW}📁 ${folder}${RESET}"

# 🌿 Git branch — green
if [ -n "$git_branch" ]; then
  line="${line}${SEP}${GREEN}🌿 ${git_branch}${RESET}"
fi

# 📊 Context remaining — blue (color shifts to red when low)
if [ -n "$remaining" ]; then
  remaining_int=$(printf '%.0f' "$remaining")
  if [ "$remaining_int" -le 15 ]; then
    ctx_color="${RED}${BOLD}"
  elif [ "$remaining_int" -le 30 ]; then
    ctx_color="${YELLOW}"
  else
    ctx_color="${BLUE}"
  fi
  line="${line}${SEP}${ctx_color}📊 ${remaining_int}% left${RESET}"
fi

# 💰 Money spent — magenta
line="${line}${SEP}${MAGENTA}💰 \$${cost}${RESET}"

# ⏱️ Session duration — red
line="${line}${SEP}${RED}⏱️  ${duration}${RESET}"

printf "%b" "$line"
