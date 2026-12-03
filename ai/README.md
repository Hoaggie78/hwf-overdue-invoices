# Overdue Invoices helper for Claude and ChatGPT

A free AI helper that walks you through setting up Overdue Invoices one step at a time, fixes errors, and helps with the job itself. Use whichever AI you already have.

## Claude (claude.ai, any plan that has Skills)

1. Download **[overdue-invoices-claude-skill.zip](../dist/overdue-invoices-claude-skill.zip)** (click it, then the **Download raw file** button).
2. In Claude, open **Settings → Capabilities**, find **Skills**, click **Upload skill**, and pick the zip.
3. Start a chat and say: *"Rewrite my three reminder emails to sound like me."*

Claude uses the skill on its own whenever you mention Overdue Invoices.

## ChatGPT (a custom GPT you make in 2 minutes)

You need a ChatGPT plan that can create GPTs.

1. Go to **[chatgpt.com/gpts/editor](https://chatgpt.com/gpts/editor)** and click **Configure**.
2. Fill in:
   - **Name:** Overdue Invoices helper
   - **Description:** Rewrites your invoice reminders in your voice and helps you follow up on unpaid invoices without the awkwardness.
   - **Instructions:** open **[instructions.md](chatgpt/instructions.md)**, click **Copy raw file**, and paste.
   - **Conversation starters:**
     - Rewrite my three reminder emails to sound like me
     - Help me set up the Overdue Invoices sheet
     - Write a script for calling a customer 60 days late
     - Which columns in my export will the sheet use?
   - **Knowledge:** upload this repo's [README.md](../README.md) (download it first).
   - **Capabilities:** tick **Code Interpreter & Data Analysis** (so it can read a file you upload). Web search is not needed.
3. Click **Create**. Choose **Only me** or **Anyone with the link**.

## What the helper will and won't do

- It walks you through each step and waits for you.
- It reads error messages and tells you the fix.
- It never asks for passwords or access tokens. If you paste one, it tells you to replace it.
- It doesn't give legal or tax advice.
