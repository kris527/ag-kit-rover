#!/bin/bash
# AI Rover GitHub Onboarding Helper

echo "🚀 GitHub Onboarding Helper"

# 1. Check if Git is initialized
if [ ! -d ".git" ]; then
    echo "🔧 Initializing local git repository..."
    git init
    git branch -M main
fi

# 2. Stage and commit all current progress
echo "📦 Staging current AI Pilot - Simplified Version files..."
git add .
git commit -m "Initial commit of AI Pilot - Simplified Version"

# 3. Prompt for GitHub Remote
echo "🔗 Connect to GitHub..."
echo "Enter your GitHub Repository URL (e.g., https://github.com/user/ai-rover.git):"
read git_url

if [ -n "$git_url" ]; then
    git remote add origin "$git_url"
    echo "✅ Remote added. Pushing to GitHub..."
    git push -u origin main
else
    echo "⚠️ No URL provided. Local commits are saved. Run 'git remote add origin URL' later."
fi
