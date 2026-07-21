# DeepL Translation GNOME Extension

A lightweight GNOME Shell extension that provides quick language translation using the DeepL API.

## Requirements

- GNOME Shell
- GNOME Extensions / Extension Manager
- DeepL API Key (Free or Pro)

## Installation

1. Clone or download this repository.

2. Copy the extension folder into your GNOME extensions directory:

```bash
cp -r deepl-translate@phuon2412@gmail.com ~/.local/share/gnome-shell/extensions/
```

3. Open **Extension Manager**.

4. Enable the **DeepL Translation** extension.

5. Open the extension settings (gear icon) and configure:

   - Your DeepL API Key
   - Source language
   - Target language

> You can add more supported languages by modifying the language configuration.

## Features

### Clipboard Translation

- Select and copy text from any application.
- Hover over the extension icon and click to translate the copied text.

### Manual Translation

- Enter text directly into the translation input box.
- Translate text using DeepL API and translate button.

### Refresh Translation

- Refresh the translation result with a single click.

## Configuration

The extension settings allow you to customize:

- DeepL API Key
- Source language
- Target language

Your API key is stored locally in your GNOME extension settings.

## Supported Languages

The extension uses languages supported by DeepL.

You can extend the available language list by updating the language configuration.

## Troubleshooting

### Extension does not appear in Extension Manager

Make sure the extension directory name is exactly:

```text
deepl-translate@phuon2412@gmail.com
```

Then restart GNOME Shell or log out and log back in.

### Translation does not work

Check:

- Your DeepL API key is valid.
- Your API usage limit has not been exceeded.
- Your internet connection is available.

## To-do in the future

1. Usage counting
