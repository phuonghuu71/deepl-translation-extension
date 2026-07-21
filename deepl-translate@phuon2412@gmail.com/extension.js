import Clutter from "gi://Clutter";
import GLib from "gi://GLib";
import GObject from "gi://GObject";
import St from "gi://St";

import { Extension } from "resource:///org/gnome/shell/extensions/extension.js";
import * as PanelMenu from "resource:///org/gnome/shell/ui/panelMenu.js";
import * as PopupMenu from "resource:///org/gnome/shell/ui/popupMenu.js";

import * as Main from "resource:///org/gnome/shell/ui/main.js";
import { deepLTranslateText } from "./api.js";
import { LANGS } from "./constant.js";
import { showChoiceLabel } from "./utils.js";

const TranslateItem = GObject.registerClass(
  class TranslateItem extends PopupMenu.PopupBaseMenuItem {
    _init(menu, settings) {
      super._init({
        reactive: false,
      });
      this._menu = menu;

      this._box = new St.BoxLayout({
        vertical: true,
        style_class: "translate-menu-box",
      });

      // Header
      this._headerBox = new St.BoxLayout({
        vertical: false,
        style_class: "header-box",
      });

      this._translateLabel = new St.Label({
        name: "translateLabel",
        text:
          showChoiceLabel(LANGS, settings.get_string("source-lang")) +
          " -> " +
          showChoiceLabel(LANGS, settings.get_string("target-lang")),
        x_expand: true,
        x_align: Clutter.ActorAlign.START,
        y_align: Clutter.ActorAlign.CENTER,
        style_class: "text-base",
      });

      this._refreshButton = new St.Button({
        child: new St.Icon({
          icon_name: "view-refresh-symbolic",
          icon_size: 16,
        }),
        style_class: "button text-base",
        can_focus: true,
      });

      this._refreshButton.connect("clicked", () => {
        this._refreshClipboard(settings);
      });
      // Header

      // Translate text
      this._translateBox = new St.BoxLayout({
        vertical: false,
        style_class: "translate-box",
      });

      this._translateEntry = new St.Entry({
        name: "translateEntry",
        hint_text: "Translate",
        x_expand: true,
        y_expand: true,
        can_focus: true,
        track_hover: true,
        style_class: "translate-entry text-base",
      });

      this._translateButton = new St.Button({
        label: "A文",
        x_expand: false,
        can_focus: true,
        style_class: "button text-base",
      });

      this._translateButton.connect("clicked", async () => {
        const text = this._translateEntry.get_text();
        const result = await this._runTranslate(settings, text);

        if (result) {
          this._translatedText.set_text(result.translations[0].text);
          this._translatedText.visible = true;
        }
      });
      // Translate text

      // Pasted text
      this._clipboardLabel = new St.Label({
        name: "clipboardLabel",
        text: "",
        y_expand: true,
        style_class: "text-base",
      });
      this._clipboardLabel.clutter_text.line_wrap = true;
      this._clipboardLabel.visible = false;
      // Pasted text

      // Translated text
      this._translatedText = new St.Label({
        name: "translatedText",
        text: "",
        visible: false,
        y_expand: true,
        style_class: "text-base",
      });
      this._translatedText.clutter_text.line_wrap = true;
      // Translated text

      this._clipboard = St.Clipboard.get_default();
      this._lastClipboardText = "";
      this._lastTranslatedClipboardText = "";
      this._clipboardPollId = null;

      this._headerBox.add_child(this._translateLabel);
      this._headerBox.add_child(this._refreshButton);

      this._translateBox.add_child(this._translateEntry);
      this._translateBox.add_child(this._translateButton);

      this._box.add_child(this._headerBox);
      this._box.add_child(this._translateBox);
      this._box.add_child(this._clipboardLabel);
      this._box.add_child(this._translatedText);

      this.add_child(this._box);

      this._menu.connect("open-state-changed", (menu, open) => {
        if (open) {
          // Hide translated text on menu open
          this._translatedText.visible = false;
          // Listen to clipboard
          this._startClipboardWatch(settings);
        } else {
          // Stop clipboard listener when close menu
          this._stopClipboardWatch();
          // Clear text input while closing
          this._clearTextInput();
        }
      });
    }

    _refreshClipboard(settings) {
      // Force a fresh check even if we already translated this exact text
      this._lastClipboardText = "";
      this._lastTranslatedClipboardText = "";
      this._translatedText.visible = false;
      this._clipboardLabel.visible = false;

      // Clear text input
      this._clearTextInput();

      // Clear Primary Clipboard
      this._clipboard.set_text(St.ClipboardType.PRIMARY, "");

      // Restart the watch if it had already stopped after a previous translation
      this._startClipboardWatch(settings);
    }

    async _runTranslate(settings, text) {
      if (!text) {
        this._translatedText.visible = false;
        return null;
      }

      const apiKey = settings.get_string("api-key");
      const sourceLang = settings.get_string("source-lang");
      const targetLang = settings.get_string("target-lang");
      const selectedTool = settings.get_string("tools");
      const payload = {
        apiKey,
        text,
        sourceLang,
        targetLang,
      };

      try {
        switch (selectedTool) {
          case "deepl-free":
            const translatedText = await deepLTranslateText(payload);
            if (translatedText) {
              return translatedText;
            }
            break;
        }
      } catch (e) {
        logError(e, "_runTranslate failed.");
        return null;
      }
    }

    _startClipboardWatch(settings) {
      if (this._clipboardPollId) return;

      // Setting clipboard to this._clipboardLabel
      this._clipboardPollId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 400, () => {
        if (this._translateInFlight) return GLib.SOURCE_CONTINUE;
        // St.ClipboardType.PRIMARY is not automatically cleared for most of the application
        // For ex. Text Editor does clear this value when hover to nothing
        this._clipboard.get_text(St.ClipboardType.PRIMARY, async (clipboard, text) => {
          const hasText = text && text.trim().length > 0;

          // If contains text, run translate and set clipboard text
          if (hasText) {
            // Check if text is different from the last clipboard text
            if (text !== this._lastClipboardText) {
              this._translateInFlight = true;
              this._clipboardLabel.set_text(text);
              const result = await this._runTranslate(settings, text);
              this._translateInFlight = false;
              if (result) {
                this._translatedText.set_text(result.translations[0].text);
                this._translatedText.visible = true;

                this._lastClipboardText = text;
                this._lastTranslatedClipboardText = result.translations[0].text;
              }
            } else {
              this._clipboardLabel.set_text(this._lastClipboardText);
              this._translatedText.visible = true;
              this._translatedText.set_text(this._lastTranslatedClipboardText);
            }
          }

          // Show clipboard text _clipboardLabel if clipboard doesn't contain text
          this._clipboardLabel.visible = hasText;
          // Hide translate input _translateEntry if clipboard contains text
          this._translateBox.visible = !hasText;
        });
        return GLib.SOURCE_CONTINUE;
      });
    }

    // When closing menu, remove all clipboard if exists
    _stopClipboardWatch() {
      if (this._clipboardPollId) {
        GLib.source_remove(this._clipboardPollId);
        this._clipboardPollId = null;
      }
    }

    _clearTextInput() {
      this._translateEntry.set_text("");
      this._clipboardLabel.set_text("");
      this._translatedText.set_text("");
    }
  },
);

const Indicator = GObject.registerClass(
  class Indicator extends PanelMenu.Button {
    _init(settings) {
      super._init(0.0, "Translate Extension");

      // Add an icon
      this.add_child(
        new St.Label({
          text: "A文",
          style_class: "system-status-icon text-base",
          y_align: Clutter.ActorAlign.CENTER,
        }),
      );

      this._translateSection = new TranslateItem(this.menu, settings);

      this.menu.addMenuItem(this._translateSection);
    }

    destroy() {
      // Clean up clipboard listener
      this._translateSection._stopClipboardWatch();
      this._translateSection._clearTextInput();
      // Let parent clean up
      super.destroy();
    }
  },
);

export default class TranslateTextExtension extends Extension {
  enable() {
    this._settings = this.getSettings();
    this._indicator = new Indicator(this._settings);
    Main.panel.addToStatusArea(this.uuid, this._indicator);
  }

  disable() {
    this._indicator.destroy();
    this._indicator = null;
    this._settings = null;
  }
}
